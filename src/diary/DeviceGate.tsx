import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { downloadBackup, localLibrary } from "./backup";
import { createBackup, type Backup } from "./backupFormat";
import { DeviceControls } from "./deviceControls";
import { readDesign } from "./designPreferences";
import { acquireWorkspace, cacheFor, cloudLibrary, DeviceError, deviceRequest, startSync, type Cached, type Cloud, type DeviceStatus, type Grant, type SyncState } from "./deviceSync";
import { DiaryDialog } from "./DiaryDialog";
import { newJournal } from "./journal";
import { Paper } from "./parts";
import "./device.css";

type Phase = "checking" | "local" | "email" | "pin" | "enroll" | "start" | "open" | "failed";
type Prepared = { grant: Grant; cache: Awaited<ReturnType<typeof cacheFor>>; original: Backup; remote: Cloud };
const marker = "the-lost-atlas:device-connected";
const errorText = (error: unknown) => error instanceof Error && !(error instanceof TypeError) ? error.message : "연결하지 못했어요. 인터넷을 확인하고 다시 시도해 주세요.";
const statusInitial: SyncState = { conflict: false, failed: false, cacheFailed: false, message: "동기화 상태를 확인하고 있어요…" };

export function DeviceGate({ children }: { children: (status: ReactNode) => ReactNode }) {
  const [phase, setPhase] = useState<Phase>("checking");
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [status, setStatus] = useState(statusInitial);
  const [choice, setChoice] = useState<"review" | "remote" | "here" | null>(null);
  const controller = useRef<ReturnType<typeof startSync> | null>(null);
  const releaseLock = useRef<(() => void) | null>(null);
  const navigate = useNavigate();
  const initial = useRef<Promise<{ status: DeviceStatus; verified: boolean; issue?: string }> | null>(null);

  function release() { releaseLock.current?.(); releaseLock.current = null; }

  function check() {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    const authError = url.searchParams.has("error_code") || url.searchParams.has("error_description") || /(?:^|[#&])error(?:=|_)/.test(url.hash);
    if (code || authError) {
      // Verification codes must not remain in the page address or browser history.
      void navigate("/settings", { replace: true });
    }
    return (async () => {
      const status = await deviceRequest<DeviceStatus>("device");
      if (code) {
        try { await deviceRequest("verify", "POST", { code }); return { status, verified: true }; }
        catch (error) { return { status, verified: false, issue: errorText(error) }; }
      }
      return { status, verified: false, issue: authError ? "메일 링크가 만료됐어요. 새 메일을 요청해 주세요." : undefined };
    })();
  }

  function applyCheck({ status, verified, issue }: Awaited<ReturnType<typeof check>>) {
    let known = status.connected;
    try { known ||= localStorage.getItem(marker) === "1"; if (status.connected) localStorage.setItem(marker, "1"); }
    catch { /* The server check can still recognize the browser. */ }
    setConnected(known);
    setError(issue ?? "");
    setPhase(verified ? "enroll" : issue ? "email" : status.pinAvailable ? "pin" : known ? "email" : "local");
  }

  useEffect(() => {
    let mounted = true;
    initial.current ??= check();
    void initial.current.then((result) => { if (mounted) applyCheck(result); }, () => {
      if (!mounted) return;
      try { if (localStorage.getItem(marker) !== "1") { setPhase("local"); return; } } catch { /* Keep the gate closed if we cannot check storage. */ }
      setPhase("failed"); setError("연결 상태를 확인하지 못했어요. 인터넷을 확인한 뒤 다시 시도해 주세요.");
    });
    return () => { mounted = false; };
    // Email exchange is one-use, including under React's development effect replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function open(grant: Grant, cache: Prepared["cache"], data: Cached) {
    controller.current = startSync(grant, cache, data, setStatus);
    setPrepared(null); setNote(""); setPhase("open");
  }

  async function prepare(grant: Grant) {
    const cache = await cacheFor(grant);
    const cached = await cache.read();
    if (cached) { open(grant, cache, cached); return; }
    const [remote, original] = await Promise.all([cloudLibrary(grant), localLibrary()]);
    const local = createBackup(original.snapshot, readDesign(original.rawDesign));
    const templates = newJournal(Date.now()).maps;
    const populated = !!(local.journal.entries.length || local.drafts.length || Object.keys(local.design).length ||
      JSON.stringify(local.journal.maps) !== JSON.stringify(templates));
    if (remote.library && !populated) { open(grant, cache, { library: remote.library, revision: remote.revision, dirty: false }); return; }
    if (!populated) { open(grant, cache, { library: local, revision: 0, dirty: false }); return; }
    setPrepared({ grant, cache, original: local, remote });
    setPhase("start");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(""); setNote("");
    try {
      if (phase === "email") {
        await deviceRequest("email", "POST", { email: form.get("email"), origin: location.origin });
        setNote("메일을 요청했어요. 받은 편지함에 없으면 스팸함도 확인해 주세요. 받은 링크는 요청한 기기의 같은 브라우저에서 열어 주세요.");
      } else {
        const pin = form.get("pin");
        if (phase === "enroll" && pin !== form.get("pinConfirm")) { setError("두 번호가 다르게 입력됐어요."); return; }
        releaseLock.current = await acquireWorkspace();
        const grant = await deviceRequest<Grant>(phase === "enroll" ? "enroll" : "unlock", "POST", { pin });
        setConnected(true);
        try { localStorage.setItem(marker, "1"); } catch { /* Server still recognizes this device. */ }
        try { await prepare(grant); }
        catch (error) {
          release(); setPhase("pin"); throw error;
        }
      }
    } catch (error) {
      release();
      if (error instanceof DeviceError && error.status === 401) setPhase("email");
      setError(errorText(error));
    } finally { setBusy(false); }
  }

  async function chooseStart(importLocal: boolean) {
    if (!prepared || busy) return;
    const { remote, grant, cache, original } = prepared;
    setBusy(true); setError("");
    try {
      if (importLocal) {
        const latest = await localLibrary();
        const design = readDesign(latest.rawDesign);
        if (JSON.stringify([original.journal, original.drafts, original.design]) !== JSON.stringify([latest.snapshot.journal, latest.snapshot.drafts, design])) {
          setPrepared({ ...prepared, original: createBackup(latest.snapshot, design) });
          setError("이 브라우저의 서재가 바뀌었어요. 바뀐 자료를 확인한 뒤 다시 선택해 주세요.");
          return;
        }
      }
      const library = remote.library ?? (importLocal ? original : createBackup({ journal: newJournal(Date.now()), drafts: [] }, {}));
      open(grant, cache, { library, revision: remote.revision, dirty: importLocal && !remote.library });
    } catch (error) { setError(errorText(error)); }
    finally { setBusy(false); }
  }

  async function backup(original = false) {
    try { await downloadBackup(original); setNote("다운로드 목록에서 백업 파일을 확인해 주세요."); }
    catch (error) { setError(errorText(error)); }
  }

  async function lock() {
    if (!controller.current || status.cacheFailed) return;
    setPhase("pin"); setChoice(null); setNote(""); setError("");
    await controller.current.close(); controller.current = null;
    release();
  }

  async function resolveConflict(remote: boolean) {
    setBusy(true); setError("");
    try {
      if (remote) await controller.current?.useRemote(); else await controller.current?.keepHere();
      setChoice(null);
    } catch (error) { setError(errorText(error)); }
    finally { setBusy(false); }
  }

  if (phase === "local" || phase === "open") {
    const controls = { connected: phase === "open", begin: () => { setNote(""); setError(""); setPhase("email"); } };
    const strip = phase === "open" && <div className="device-strip" aria-label="기기 동기화">
      <p role="status">{status.message}</p>
      <div className="form-actions">
        {status.conflict ? <button className="paper-button" onClick={() => { setChoice("review"); setError(""); setNote(""); }}>충돌 확인</button> :
          status.failed && <button className="paper-button" onClick={() => void controller.current?.retry()}>동기화 다시 시도</button>}
        <button className="paper-button" disabled={status.cacheFailed} onClick={() => void lock()}>서재 잠그기</button>
      </div>
      {choice && <DiaryDialog title={choice === "review" ? "두 기기의 변경을 확인해 주세요" : choice === "remote" ? "다른 기기의 서재를 불러올까요?" : "이 기기의 서재를 다른 기기에 반영할까요?"} close={() => setChoice(null)} busy={busy}>
        <p className="record-dialog-copy">{choice === "review" ? "이 기기의 변경은 아직 올라가지 않았어요. 덮어쓰기 전에 현재 서재를 백업할 수 있어요." : choice === "remote" ? "이 기기에서 아직 동기화하지 않은 변경을 다른 기기의 내용으로 바꿔요." : "다른 기기가 마지막으로 저장한 서재를 이 기기의 내용으로 바꿔요. 그 사이 다시 바뀌면 덮어쓰지 않아요."}</p>
        <p role="status">{note}</p>{error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button className="paper-button" disabled={busy} onClick={() => setChoice(choice === "review" ? null : "review")}>취소</button>
          <button className="paper-button" disabled={busy} onClick={() => void backup()}>이 기기 서재 백업</button>
          {choice === "review" ? <>
            <button className="paper-button" onClick={() => setChoice("remote")}>다른 기기 내용 선택</button>
            <button className="paper-button" onClick={() => setChoice("here")}>이 기기 내용 선택</button>
          </> : <button className="wax-button" disabled={busy} onClick={() => void resolveConflict(choice === "remote")}>{busy ? "처리 중…" : choice === "remote" ? "다른 기기 내용으로 바꾸기" : "이 기기 내용으로 바꾸기"}</button>}
        </div>
      </DiaryDialog>}
    </div>;
    return <DeviceControls value={controls}>{children(strip)}</DeviceControls>;
  }

  return <div className="diary-app device-gate"><main className="device-desk">
    <p className="device-brand" lang="en" translate="no">The Lost Atlas</p>
    <Paper className="design-console device-card">
      <h1>{phase === "pin" ? "나의 서재 열기" : phase === "enroll" ? "이 기기의 잠금 번호 정하기" : phase === "start" ? "처음 연결한 서재" : "서재 기기 연결"}</h1>
      {phase === "checking" && <p role="status">이 기기의 연결 상태를 확인하고 있어요…</p>}
      {phase === "failed" && <button type="button" className="paper-button" onClick={() => window.location.reload()}>연결 상태 다시 확인</button>}
      {phase === "start" && prepared && <>
        <p>이 브라우저에 글 {prepared.original.journal.entries.length.toLocaleString("ko-KR")}편과 지도 {prepared.original.journal.maps.length.toLocaleString("ko-KR")}개가 있어요.</p>
        <p>{prepared.remote.library ? "다른 기기 서재가 이미 있어요. 이 브라우저의 기존 자료는 옮기지 않고 그대로 남겨 둘게요." : "지금 가져오기를 선택하면 글, 깃발, 지도, 원고와 디자인을 다른 기기에서도 볼 수 있어요. 가져오지 않아도 기존 자료는 이 브라우저에 남아요."}</p>
        <div className="form-actions">
          <button type="button" className="paper-button" disabled={busy} onClick={() => void backup(true)}>기존 서재 백업</button>
          <button type="button" className="paper-button" disabled={busy} onClick={() => void chooseStart(false)}>{prepared.remote.library ? "다른 기기 서재 열기" : "기존 자료 없이 시작"}</button>
          {!prepared.remote.library && <button type="button" className="wax-button" disabled={busy} onClick={() => void chooseStart(true)}>기존 자료 가져와 동기화</button>}
        </div>
      </>}
      {(phase === "email" || phase === "enroll" || phase === "pin") && <form key={phase} onSubmit={submit}>
        {phase === "email" ? <>
          <p>이 서재를 연결할 때 사용한 계정의 이메일로 본인 확인 링크를 받아요. 다른 기기에서도 같은 주소를 사용해 주세요.</p>
          <label className="field-label" htmlFor="atlas-email">이메일</label>
          <input className="diary-field" id="atlas-email" name="email" type="email" autoComplete="email" maxLength={254} spellCheck={false} required />
        </> : <>
          <p>{phase === "enroll" ? "연결한 이 기기에서 사용할 숫자 6자리를 정해 주세요." : "이 기기에 정한 숫자 6자리를 입력해 주세요."}</p>
          <label className="field-label" htmlFor="atlas-pin">잠금 번호</label>
          <input className="diary-field" id="atlas-pin" name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete={phase === "enroll" ? "new-password" : "current-password"} required />
          {phase === "enroll" && <><label className="field-label" htmlFor="atlas-confirm">잠금 번호 다시 입력</label><input className="diary-field" id="atlas-confirm" name="pinConfirm" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="new-password" required /></>}
        </>}
        <div className="form-actions">
          <button className="wax-button" type="submit" disabled={busy}>{busy ? "연결 중…" : phase === "email" ? "본인 확인 메일 보내기" : phase === "enroll" ? "번호 설정하고 연결" : "서재 열기"}</button>
          {phase === "pin" && <button className="paper-button" type="button" disabled={busy} onClick={() => { setError(""); setPhase("email"); }}>이메일로 다시 확인</button>}
          {phase === "email" && !connected && <button className="paper-button" type="button" disabled={busy} onClick={() => { setError(""); setNote(""); setPhase("local"); }}>연결하지 않고 돌아가기</button>}
        </div>
      </form>}
      <p role="status">{note}</p>{error && <p className="form-error" role="alert">{error}</p>}
    </Paper>
  </main></div>;
}
