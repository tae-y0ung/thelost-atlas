// Run against the preview frontend. The Worker uses a fresh in-memory database and simulated email.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { Miniflare } from "miniflare";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? "/usr/local/lib/node_modules/playwright");
const base = "http://localhost:5173";
const owner = "atlas-test@example.test";
const mailbox = new Map();
const deliveries = new Map();
const { outputFiles } = await build({ entryPoints: ["worker/index.ts"], bundle: true, write: false, format: "esm" });
const worker = new Miniflare({ workers: [{
  config: { name: "atlas-test", compatibilityDate: "2025-10-01", manifest: { mainModule: "app.js", modulesRoot: process.cwd(), modules: { "app.js": { type: "esm", contents: outputFiles[0].text } } }, env: { DB: { type: "d1", id: "atlas-test" } } },
  dev: { outboundService: { type: "fetcher", async handler(request) {
    const url = new URL(request.url);
    assert.equal(url.hostname, "ijpkgbcsqhrwssefydwz.supabase.co");
    const body = await request.json();
    if (url.pathname.endsWith("/otp")) {
      const code = randomUUID();
      mailbox.set(code, body);
      deliveries.set(body.email, code);
      return Response.json({ ok: true });
    }
    assert.equal(url.pathname, "/auth/v1/token");
    const sent = mailbox.get(body.auth_code);
    if (!sent || createHash("sha256").update(body.code_verifier).digest("base64url") !== sent.code_challenge) return new Response(null, { status: 400 });
    mailbox.delete(body.auth_code);
    return Response.json({ user: { id: sent.email === owner ? "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" : "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", email_confirmed_at: "2026-12-11T00:00:00Z" } });
  } } },
}] });
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const errors = [];
const database = await worker.getD1Database("DB");
const schema = (await readFile("schema.sql", "utf8")).replace(/^--.*$/gm, "");
await database.batch(schema.split(";").map(s => s.trim()).filter(Boolean).map(s => database.prepare(s)));

async function setup(viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", error => errors.push(error.message));
  const control = { blockSaves: false };
  await context.route("**/api/atlas/**", async route => {
    const req = route.request();
    if (control.blockSaves && req.method() === "PUT") return route.abort("internetdisconnected");
    const headers = await req.allHeaders();
    headers["cf-connecting-ip"] = `192.0.2.${setup.count}`;
    const response = await worker.dispatchFetch(req.url(), { method: req.method(), headers, body: req.postDataBuffer() ?? undefined });
    // route.fulfill only supports a single Set-Cookie value. Preserve each HttpOnly cookie on the browser context.
    for (const header of response.headers.getSetCookie()) {
      assert.match(header, /HttpOnly/i); assert.match(header, /Secure/i);
      const [pair] = header.split(";");
      const [name, value] = pair.split("=");
      if (/max-age=0/i.test(header)) await context.clearCookies({ name });
      else await context.addCookies([{ name, value, domain: "localhost", path: "/", httpOnly: true, secure: true, sameSite: /samesite=lax/i.test(header) ? "Lax" : "Strict" }]);
    }
    const responseHeaders = Object.fromEntries(response.headers);
    delete responseHeaders["set-cookie"];
    await route.fulfill({ status: response.status, headers: responseHeaders, body: await response.text() });
  });
  setup.count++;
  return { page, context, control };
}
setup.count = 1;

const btn = (p, name) => p.getByRole("button", { name, exact: true });
const wait = (p, text) => p.getByText(text, { exact: true }).waitFor();
const pin = (p, name) => p.getByLabel(name, { exact: true });
const go = (p, path) => p.getByRole("link", { name: path, exact: true }).click();
const direct = (p, path) => p.goto(`${base}${path}`);
const sync = (p) => wait(p, "다른 기기와 동기화됐어요.");
const text = (label) => `${label} 글입니다. 글 복원과 기기 간 충돌이 제대로 표시되는지 확인하기 위해 실제 글이 아닌 긴 테스트 단락을 작성해 봅니다.`;
async function enroll(p, email, number) {
  await direct(p, "/settings");
  await btn(p, "이 기기 연결").click();
  await p.getByLabel("이메일", { exact: true }).fill(email);
  await btn(p, "본인 확인 메일 보내기").click();
  await p.getByText(/메일을 요청했어요/).waitFor();
  await direct(p, `/settings?code=${deliveries.get(email)}`);
  await pin(p, "잠금 번호").fill(number);
  await pin(p, "잠금 번호 다시 입력").fill(number);
  await btn(p, "번호 설정하고 연결").click();
}
async function unlock(p, number) {
  await pin(p, "잠금 번호").fill(number);
  await btn(p, "서재 열기").click();
}
async function edit(p, body) {
  await btn(p, "글 수정").click(); await p.getByLabel("나의 이야기").fill(body); await btn(p, "수정한 글 저장").click();
  await wait(p, "수정한 글을 저장했어요.");
}
async function records(p) {
  await go(p, "기록 보관함"); await p.locator(".records-list a").first().click();
}

try {
  const a = await setup({ width: 1240, height: 880 });
  const b = await setup({ width: 388, height: 851 });
  const guest = await setup({ width: 1024, height: 768 });
  const first = a.page, second = b.page;
  await direct(first, "/write");
  await first.getByLabel("나의 이야기").fill(text("연결 전"));
  await first.getByLabel("저장할 지도").selectOption("first");
  await btn(first, "글 저장").click();
  await wait(first, "오늘의 글을 저장했어요");
  await enroll(first, owner, "012345");
  await btn(first, "기존 자료 가져와 동기화").waitFor();
  assert.equal((await database.prepare("SELECT count(*) AS n FROM atlas_cloud").first()).n, 0);
  await btn(first, "기존 자료 가져와 동기화").click();
  await sync(first);
  await enroll(second, owner, "654321");
  await sync(second);
  await records(first); await records(second);
  await second.getByText(text("연결 전"), { exact: true }).waitFor();
  await btn(second, "서재 잠그기").click();
  await second.getByRole("heading", { name: "나의 서재 열기" }).waitFor();
  assert.equal(await second.getByText(text("연결 전"), { exact: true }).count(), 0);
  await unlock(second, "000000"); await second.getByRole("alert").filter({ hasText: "4번" }).waitFor();
  await unlock(second, "654321"); await second.getByText(text("연결 전"), { exact: true }).waitFor();

  await go(first, "설정"); await first.getByLabel("글꼴", { exact: true }).selectOption("batang"); await sync(first);
  await go(second, "설정"); await second.waitForFunction(() => document.querySelector('select[name="글꼴"]')?.value === "batang" || document.querySelector('.diary-app')?.dataset.font === "batang", null, { timeout: 13000 });
  await records(first); await records(second);

  a.control.blockSaves = true;
  await edit(first, text("첫 번째 기기"));
  await first.getByText(/아직 동기화되지 않았어요/).waitFor();
  await first.reload(); await unlock(first, "012345");
  await first.getByText(text("첫 번째 기기"), { exact: true }).waitFor();
  await edit(second, text("두 번째 기기")); await sync(second);
  a.control.blockSaves = false;
  await btn(first, "동기화 다시 시도").click();
  await btn(first, "충돌 확인").click();
  await first.getByRole("dialog").waitFor();
  const live = JSON.parse((await database.prepare("SELECT library FROM atlas_cloud WHERE user_id LIKE 'a%'").first()).library);
  assert.equal(live.journal.entries[0].body, text("두 번째 기기"));
  await btn(first, "다른 기기 내용 선택").click(); await btn(first, "다른 기기 내용으로 바꾸기").click();
  await first.getByText(text("두 번째 기기"), { exact: true }).waitFor();
  assert.ok(await second.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  const unauthorized = await worker.dispatchFetch(`${base}/api/atlas/library`, { headers: { "x-atlas-request": "1" } });
  assert.equal(unauthorized.status, 401);
  await enroll(guest.page, "other@example.test", "012345");
  await wait(guest.page, "동기화할 변경 사항이 없어요.");
  await go(guest.page, "기록 보관함");
  assert.equal(await guest.page.locator(".records-list a").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS: email verification handshake, confirmed transfer, same-account devices, PIN lock, design sync, encrypted unsent edit recovery after reload, conflicting edits, and account isolation");
} finally {
  await browser.close(); await worker.dispose();
}
