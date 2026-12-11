import type { Context, Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { parseBackup } from "../src/diary/backupFormat";
import { type Bindings, rateLimited, sameToken, sha256 } from "./lib";

type Env = { Bindings: Bindings };
type Ctx = Context<Env>;
type Device = { id: string; user_id: string; pin_hash: string; expires: number; attempts: number; session_hash: string | null; session_expires: number };
const authURL = "https://ijpkgbcsqhrwssefydwz.supabase.co/auth/v1";
// Supabase publishable key; this is not the project management token or a service key.
const publicKey = "sb_publishable_tu-idFKxd1VfurmpO3DXpA_121fpPkf";
const day = 86_400;
const clock = () => Math.floor(Date.now() / 1000);
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
const validToken = (s: unknown): s is string => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const validPin = (s: unknown): s is string => typeof s === "string" && /^\d{6}$/.test(s);
const deviceCookie = "__Host-atlas-device";
const proofCookie = "__Host-atlas-proof";
const pkceCookie = "__Host-atlas-pkce";
const encode = (text: string) => new TextEncoder().encode(text);
const base64url = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fail = (c: Ctx, error: string, status: 400 | 401 | 403 | 409 | 413 | 429 | 503 = 400) => c.json({ error }, status);
const signInAgain = (c: Ctx) => fail(c, "이 기기의 연결이 만료됐어요. 이메일로 다시 본인 확인해 주세요.", 401);
const cookie = (c: Ctx, name: string, value: string, maxAge: number, sameSite: "Strict" | "Lax" = "Strict") =>
  setCookie(c, name, value, { httpOnly: true, secure: true, sameSite, path: "/", maxAge });

async function jsonBody(c: Ctx, limit = 4096): Promise<Record<string, unknown> | null> {
  const stream = c.req.raw.body?.getReader();
  if (!stream) return null;
  let length = 0;
  const text = new TextDecoder();
  let raw = "";
  try {
    for (;;) {
      const { done, value } = await stream.read();
      if (done) break;
      if ((length += value.byteLength) > limit) { await stream.cancel(); return null; }
      raw += text.decode(value, { stream: true });
    }
    const value = JSON.parse(raw + text.decode()) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
  finally { stream.releaseLock(); }
}

async function supabase(path: string, body: Record<string, unknown>) {
  return fetch(`${authURL}/${path}`, {
    method: "POST", headers: { apikey: publicKey, "content-type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
  });
}

async function getDevice(c: Ctx) {
  const raw = getCookie(c, deviceCookie);
  if (!validToken(raw)) return null;
  const row = await c.env.DB.prepare("SELECT * FROM atlas_devices WHERE id = ?").bind(await sha256(raw)).first<Device>();
  return row ? { raw, row } : null;
}

async function authorized(c: Ctx) {
  const session = c.req.header("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!session) return null;
  const device = await getDevice(c);
  if (!device || device.row.expires <= clock() || device.row.session_expires <= clock() || !device.row.session_hash ||
      !sameToken(device.row.session_hash, await sha256(session))) return null;
  return device.row;
}

async function pinHash(pin: string, raw: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encode(`${raw}:${pin}`), "PBKDF2", false, ["deriveBits"]);
  return base64url(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encode(salt), iterations: 100_000 }, key, 256));
}

async function sessionReply(c: Ctx, session: string, raw: string, id: string) {
  const cacheKey = base64url(await crypto.subtle.digest("SHA-256", encode(`atlas-cache-v1:${raw}`)));
  return c.json({ session, cacheKey, deviceId: id });
}

export function mountAtlas(app: Hono<Env>) {
  app.use("/atlas/*", async (c, next) => {
    if (c.req.header("x-atlas-request") !== "1") return fail(c, "서재 화면을 다시 열어 주세요.", 403);
    await next();
  });

  app.get("/atlas/device", async c => {
    const device = await getDevice(c);
    return c.json({ connected: !!device, pinAvailable: !!device && device.row.expires > clock() && device.row.attempts < 5 });
  });

  app.post("/atlas/email", async c => {
    const body = await jsonBody(c);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const origin = body?.origin;
    if (typeof origin !== "string" || ![...(c.env.ATLAS_AUTH_ORIGIN ?? "").split(","), "http://localhost:5173"].includes(origin) || !origin) {
      return fail(c, "이 주소에서는 아직 이메일 확인을 시작할 수 없어요. 연결 설정이 끝난 서재에서 다시 열어 주세요.", 503);
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(c, "이메일 주소를 확인해 주세요.");
    if (await rateLimited(c, "atlas-email", 4, 900)) return fail(c, "메일을 여러 번 요청했어요. 잠시 후 다시 시도해 주세요.", 429);
    const verifier = token();
    const challenge = base64url(await crypto.subtle.digest("SHA-256", encode(verifier)));
    const redirect = encodeURIComponent(`${origin}/settings`);
    const response = await supabase(`otp?redirect_to=${redirect}`, { email, create_user: true, code_challenge: challenge, code_challenge_method: "s256" });
    await response.body?.cancel();
    if (response.status === 429) return fail(c, "인증 메일을 너무 자주 요청했어요. 잠시 후 다시 시도해 주세요.", 429);
    if (!response.ok) return fail(c, "인증 메일을 보내지 못했어요. 연결한 계정의 이메일인지 확인해 주세요.", 503);
    cookie(c, pkceCookie, verifier, 900, "Lax");
    return c.json({ ok: true });
  });

  app.post("/atlas/verify", async c => {
    const body = await jsonBody(c);
    const verifier = getCookie(c, pkceCookie);
    if (!validToken(verifier) || typeof body?.code !== "string" || !/^[a-zA-Z0-9_-]{20,160}$/.test(body.code)) {
      return fail(c, "메일 링크를 요청한 기기와 브라우저에서 열거나 새로 요청해 주세요.");
    }
    if (await rateLimited(c, "atlas-verify", 8, 900)) return fail(c, "잠시 후 새 메일을 요청해 주세요.", 429);
    const response = await supabase("token?grant_type=pkce", { auth_code: body.code, code_verifier: verifier });
    if (!response.ok) { await response.body?.cancel(); return fail(c, "메일 링크가 만료됐거나 이미 사용됐어요. 새 메일을 요청해 주세요."); }
    const identity = await response.json<{ user?: { id?: string; email_confirmed_at?: string } }>();
    const user = identity.user;
    if (!user?.email_confirmed_at || !user.id || !/^[0-9a-f-]{36}$/.test(user.id)) return fail(c, "이메일 본인 확인이 필요해요.", 403);
    const proof = token();
    await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM atlas_verified WHERE expires <= ?").bind(clock()),
      c.env.DB.prepare("INSERT INTO atlas_verified (id, user_id, expires) VALUES (?, ?, ?)").bind(await sha256(proof), user.id, clock() + 600),
    ]);
    cookie(c, pkceCookie, "", 0, "Lax");
    cookie(c, proofCookie, proof, 600);
    return c.json({ ok: true });
  });

  app.post("/atlas/enroll", async c => {
    const proof = getCookie(c, proofCookie);
    const body = await jsonBody(c);
    if (!validToken(proof)) return signInAgain(c);
    if (!validPin(body?.pin)) return fail(c, "숫자 6자리를 입력해 주세요.");
    const verified = await c.env.DB.prepare("DELETE FROM atlas_verified WHERE id = ? AND expires > ? RETURNING user_id").bind(await sha256(proof), clock()).first<{ user_id: string }>();
    if (!verified) return signInAgain(c);
    const oldDevice = await getDevice(c);
    if (oldDevice && verified.user_id !== oldDevice.row.user_id) return fail(c, "이 기기를 처음 연결했던 것과 같은 이메일로 본인 확인해 주세요.", 403);
    const raw = oldDevice?.raw ?? token();
    const id = await sha256(raw);
    const salt = token();
    const pin = `${salt}:${await pinHash(body.pin, raw, salt)}`;
    const session = token();
    await c.env.DB.prepare(`INSERT INTO atlas_devices (id, user_id, pin_hash, expires, session_hash, session_expires)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET pin_hash = excluded.pin_hash, expires = excluded.expires,
      session_hash = excluded.session_hash, session_expires = excluded.session_expires, attempts = 0`)
      .bind(id, verified.user_id, pin, clock() + 30 * day, await sha256(session), clock() + 12 * 3600).run();
    cookie(c, deviceCookie, raw, 365 * day);
    cookie(c, proofCookie, "", 0);
    return sessionReply(c, session, raw, id);
  });

  app.post("/atlas/unlock", async c => {
    const body = await jsonBody(c);
    if (!validPin(body?.pin)) return fail(c, "숫자 6자리를 입력해 주세요.");
    const device = await getDevice(c);
    if (!device) return signInAgain(c);
    const { raw, row } = device;
    const attempt = await c.env.DB.prepare(`UPDATE atlas_devices SET attempts = attempts + 1
      WHERE id = ? AND expires > ? AND attempts < 5 RETURNING attempts, pin_hash`).bind(row.id, clock()).first<{ attempts: number; pin_hash: string }>();
    if (!attempt) return signInAgain(c);
    const [salt, hash] = attempt.pin_hash.split(":");
    if (!sameToken(await pinHash(body.pin, raw, salt), hash)) {
      if (attempt.attempts >= 5) return signInAgain(c);
      return fail(c, `번호가 다르게 입력됐어요. ${5 - attempt.attempts}번 더 시도할 수 있어요.`, 403);
    }
    const session = token();
    const updated = await c.env.DB.prepare(`UPDATE atlas_devices SET attempts = 0, session_hash = ?, session_expires = ?
      WHERE id = ? AND pin_hash = ? AND expires > ?`).bind(await sha256(session), clock() + 12 * 3600, row.id, attempt.pin_hash, clock()).run();
    return updated.meta.changes ? sessionReply(c, session, raw, row.id) : signInAgain(c);
  });

  app.post("/atlas/lock", async c => {
    const device = await authorized(c);
    if (device) await c.env.DB.prepare("UPDATE atlas_devices SET session_hash = NULL, session_expires = 0 WHERE id = ? AND session_hash = ?")
      .bind(device.id, device.session_hash).run();
    return c.json({ ok: true });
  });

  app.get("/atlas/library", async c => {
    const device = await authorized(c);
    if (!device) return signInAgain(c);
    const current = await c.env.DB.prepare("SELECT revision, library FROM atlas_cloud WHERE user_id = ?").bind(device.user_id).first<{ revision: number; library: string }>();
    return c.json(current ? { revision: current.revision, library: JSON.parse(current.library) } : { revision: 0, library: null });
  });

  app.put("/atlas/library", async c => {
    const device = await authorized(c);
    if (!device) return signInAgain(c);
    const body = await jsonBody(c, 1_500_000);
    if (!body) return fail(c, "동기화할 자료가 너무 크거나 올바르지 않아요. 현재 서재를 백업해 주세요.", 413);
    const rev = body.revision;
    if (typeof rev !== "number" || !Number.isSafeInteger(rev) || rev < 0) return fail(c, "서재를 다시 열어 주세요.");
    let library: string;
    try { library = JSON.stringify(parseBackup(body.library)); }
    catch { return fail(c, "동기화할 자료를 읽을 수 없어요. 현재 서재를 백업해 주세요."); }
    const result = rev === 0 ? await c.env.DB.prepare("INSERT OR IGNORE INTO atlas_cloud (user_id, revision, library) VALUES (?, 1, ?)").bind(device.user_id, library).run() :
      await c.env.DB.prepare("UPDATE atlas_cloud SET revision = revision + 1, library = ? WHERE user_id = ? AND revision = ?").bind(library, device.user_id, rev).run();
    if (!result.meta.changes) return fail(c, "다른 기기의 변경 사항이 먼저 저장됐어요.", 409);
    return c.json({ revision: rev + 1 });
  });
}
