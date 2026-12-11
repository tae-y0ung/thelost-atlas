import { createBackup, parseBackup, type Backup } from "./backupFormat";
import { linkedWorkspace, replaceWorkspace } from "./linkedWorkspace";
import { readProtectedCache, writeProtectedCache } from "./storage";

export type DeviceStatus = { connected: boolean; pinAvailable: boolean };
export type Grant = { session: string; cacheKey: string; deviceId: string };
export type Cloud = { revision: number; library: Backup | null };
export type Cached = { revision: number; library: Backup; dirty: boolean };
export type SyncState = { message: string; conflict: boolean; failed: boolean; cacheFailed: boolean };

export class DeviceError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function deviceRequest<T>(path: string, method = "GET", body?: object, grant?: Grant): Promise<T> {
  const response = await fetch(`/api/atlas/${path}`, {
    method, headers: { "x-atlas-request": "1", ...(body ? { "content-type": "application/json" } : {}),
      ...(grant ? { authorization: `Bearer ${grant.session}` } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15_000),
  });
  const value = await response.json().catch(() => null);
  if (!response.ok || !value) throw new DeviceError(value?.error ?? "서재 연결이 응답하지 않아요. 잠시 후 다시 시도해 주세요.", response.status);
  return value as T;
}

export async function cloudLibrary(grant: Grant): Promise<Cloud> {
  const result = await deviceRequest<Cloud>("library", "GET", undefined, grant);
  return { revision: result.revision, library: result.library ? parseBackup(result.library) : null };
}

export function acquireWorkspace(): Promise<() => void> {
  if (!navigator.locks) return Promise.reject(new Error("이 브라우저에서는 기기 연결을 열 수 없어요. 최신 브라우저에서 다시 시도해 주세요."));
  return new Promise((resolve, reject) => {
    void navigator.locks.request("the-lost-atlas-linked", { ifAvailable: true }, lock => {
      if (!lock) { reject(new Error("다른 탭에서 이 서재를 열었어요. 그 탭을 닫고 다시 시도해 주세요.")); return; }
      return new Promise<void>(release => resolve(release));
    }).catch(reject);
  });
}

export async function cacheFor(grant: Grant) {
  const bytes = Uint8Array.from(atob(grant.cacheKey.replace(/-/g, "+").replace(/_/g, "/")), ch => ch.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  return {
    async read(): Promise<Cached | undefined> {
      const stored = await readProtectedCache(grant.deviceId);
      if (!stored) return;
      const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: stored.iv }, key, stored.cipher);
      const data = JSON.parse(new TextDecoder().decode(plaintext)) as Cached;
      return { revision: data.revision, dirty: data.dirty, library: parseBackup(data.library) };
    },
    async write(data: Cached) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(data)));
      await writeProtectedCache(grant.deviceId, { iv, cipher });
    },
  };
}

type Cache = Awaited<ReturnType<typeof cacheFor>>;
const equivalent = (a: Backup, b: Backup) => JSON.stringify([a.journal, a.drafts, a.design]) === JSON.stringify([b.journal, b.drafts, b.design]);

export function startSync(grant: Grant, cache: Cache, initial: Cached, notify: (state: SyncState) => void) {
  let revision = initial.revision;
  let dirty = initial.dirty;
  let running = false;
  let closed = false;
  let cacheFailed = false;
  let failed = false;
  let conflict: Cloud | null = null;
  let work: Promise<void> = Promise.resolve();
  let pending: Cached | null = null;
  let writing = false;
  let timer: number | undefined;
  let networkMessage = "";
  linkedWorkspace.current = initial.library;

  function report() {
    if (closed) return;
    notify({ cacheFailed, failed, conflict: !!conflict, message: cacheFailed ? "이 기기에 변경 사항을 보관하지 못했어요. 화면을 닫기 전에 백업해 주세요." :
      conflict ? "두 기기에서 서재가 바뀌었어요. 어느 쪽도 덮어쓰지 않았어요." : networkMessage ||
      (dirty ? "아직 다른 기기에 반영되지 않은 변경 사항이 있어요." : revision ? "다른 기기와 동기화됐어요." : "동기화할 변경 사항이 없어요.") });
  }
  function persist() {
    const library = linkedWorkspace.current;
    if (!library) return;
    pending = { library, revision, dirty };
    if (writing) return;
    writing = true;
    work = (async () => {
      while (pending) {
        const next = pending;
        pending = null;
        try { await cache.write(next); cacheFailed = false; }
        catch { cacheFailed = true; }
        report();
      }
      writing = false;
    })();
  }
  function enqueue() {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { void sync(); }, 650);
  }
  function changed() { dirty = true; persist(); report(); enqueue(); }

  function accept(remote: Cloud, library: Backup) {
    revision = remote.revision;
    dirty = false;
    conflict = null;
    replaceWorkspace(library);
    persist();
  }

  async function sync(override = false) {
    if (closed || running || (!override && conflict)) return;
    const local = linkedWorkspace.current;
    if (!local) return;
    running = true;
    try {
      const target = override ? conflict : null;
      if (dirty || target) {
        const next = createBackup({ journal: local.journal, drafts: local.drafts }, local.design);
        const pushed = await deviceRequest<{ revision: number }>("library", "PUT", { revision: target?.revision ?? revision, library: next }, grant);
        if (closed) return;
        revision = pushed.revision;
        conflict = null;
        dirty = linkedWorkspace.current !== local;
        persist();
        if (dirty) enqueue();
      } else if (!document.querySelector("dialog[open]")) {
        const remote = await cloudLibrary(grant);
        if (!closed && !dirty && linkedWorkspace.current === local && !document.querySelector("dialog[open]") && remote.revision > revision && remote.library) accept(remote, remote.library);
      }
      failed = false;
      networkMessage = "";
    } catch (error) {
      if (closed) return;
      if (error instanceof DeviceError && error.status === 409) {
        try {
          const remote = await cloudLibrary(grant);
          if (closed) return;
          if (remote.library && linkedWorkspace.current === local && equivalent(remote.library, local)) accept(remote, local);
          else conflict = remote;
          failed = false; networkMessage = "";
        } catch { failed = true; networkMessage = "다른 기기의 변경을 확인하지 못했어요. 현재 변경은 아직 동기화되지 않았어요."; }
      } else {
        failed = true;
        networkMessage = error instanceof DeviceError ? error.message : "인터넷 연결을 확인해 주세요. 변경 사항은 아직 동기화되지 않았어요.";
      }
    } finally { running = false; report(); }
  }

  async function useRemote() {
    if (running || closed || !conflict) return;
    running = true;
    try {
      const remote = await cloudLibrary(grant);
      if (!closed && remote.library) { accept(remote, remote.library); failed = false; networkMessage = ""; }
    } catch { failed = true; networkMessage = "다른 기기의 서재를 불러오지 못했어요. 다시 시도해 주세요."; throw new Error(networkMessage); }
    finally { running = false; report(); }
  }

  const awaken = () => { if (document.visibilityState === "visible") void sync(); };
  const preventLoss = (event: BeforeUnloadEvent) => {
    if (writing || cacheFailed) { event.preventDefault(); event.returnValue = ""; }
  };
  const interval = window.setInterval(awaken, 8_000);
  window.addEventListener("online", awaken);
  window.addEventListener("focus", awaken);
  window.addEventListener("beforeunload", preventLoss);
  linkedWorkspace.onChange = changed;
  persist(); report(); void sync();
  return {
    retry: () => sync(), keepHere: () => sync(true), useRemote,
    async close() {
      closed = true;
      window.clearInterval(interval); window.clearTimeout(timer);
      window.removeEventListener("online", awaken); window.removeEventListener("focus", awaken);
      window.removeEventListener("beforeunload", preventLoss);
      linkedWorkspace.onChange = null; linkedWorkspace.current = null;
      await work;
      void deviceRequest("lock", "POST", undefined, grant).catch(() => {});
    },
  };
}
