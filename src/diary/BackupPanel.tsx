import { useRef, useState, type ChangeEvent } from "react";
import { currentLibrary, downloadBackup, readBackup, restoreBackup, type Backup } from "./backup";
import { DiaryDialog } from "./DiaryDialog";
import { useJournal } from "./JournalContext";
import { Paper } from "./parts";
import { BackupError } from "./backupFormat";
import { useDesign } from "./useDesign";
import { useDeviceControls } from "./deviceControls";

type Candidate = { backup: Backup; current: Awaited<ReturnType<typeof currentLibrary>> };
const counts = new Intl.NumberFormat("ko-KR");
const dates = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Seoul" });

export function BackupPanel() {
  const { accept } = useJournal();
  const { reload } = useDesign();
  const devices = useDeviceControls();
  const picker = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function download(original = false) {
    setBusy(true); setError(""); setNotice("");
    try { await downloadBackup(original); setNotice("다운로드를 요청했어요. 기기의 다운로드 목록에서 파일을 확인해 주세요."); }
    catch (error) { setError(error instanceof BackupError ? error.message : "백업 파일을 만들지 못했어요. 브라우저의 저장 설정을 확인하고 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setBusy(true); setNotice(""); setError("");
    try { setCandidate({ backup: await readBackup(file), current: await currentLibrary() }); }
    catch (error) { setError(error instanceof BackupError ? error.message : "백업을 열 준비를 하지 못했어요. 브라우저의 저장 설정을 확인하고 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  async function restore() {
    if (!candidate || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await restoreBackup(candidate.backup, candidate.current);
      accept(result.journal);
      reload();
      setCandidate(null);
      setNotice("글, 깃발, 지도, 임시 원고와 디자인 설정을 복원했어요.");
    } catch (error) {
      setCandidate(null);
      setError(error instanceof BackupError ? error.message : "복원하지 못했어요. 남은 저장 공간을 확인하고 다시 시도해 주세요.");
    } finally { setBusy(false); }
  }

  return <>
    <Paper className="design-console backup-panel">
      <section aria-labelledby="backup-title">
        <h2 id="backup-title">전체 백업과 복원</h2>
        <p>글, 깃발, 지도, 임시 원고와 디자인 설정을 한 파일로 보관해요. 파일에 글 내용이 들어 있으니 안전한 곳에 보관해 주세요.</p>
        <div className="backup-controls">
          <button className="paper-button" type="button" disabled={busy} onClick={() => void download()}>전체 백업 다운로드</button>
          <button className="paper-button" type="button" aria-describedby="backup-help" disabled={busy} onClick={() => picker.current?.click()}>복원할 백업 파일 선택</button>
          <input ref={picker} name="backupFile" type="file" accept=".json,application/json" aria-label="복원할 백업 파일" hidden onChange={(event) => void choose(event)} />
        </div>
        <p id="backup-help">파일을 선택하는 것만으로는 현재 서재가 바뀌지 않아요.</p>
        <p role="status">{busy && !candidate ? "파일을 확인하고 있어요…" : notice}</p>
        {error && !candidate && <p className="form-error" role="alert">{error}</p>}
      </section>
      {devices && <section className="device-settings" aria-labelledby="device-settings-title">
        <h2 id="device-settings-title">기기 연결</h2>
        <p>{devices.connected ? "이 서재가 연결됐어요. 다른 기기에서 같은 이메일로 확인해 주세요. 연결하기 전 이 브라우저에 있던 서재도 별도로 백업할 수 있어요." : "노트북, 아이패드, 휴대폰에서 같은 서재를 열 수 있어요. 처음에는 이메일로 확인하고, 이후에는 기기에서 정한 번호 6자리로 열어요."}</p>
        {devices.connected && <p>잠금 해제에는 인터넷이 필요해요. 동기화 용량을 넘으면 상단에 알려 드려요.</p>}
        <div className="backup-controls">{devices.connected ? <button className="paper-button" type="button" disabled={busy} onClick={() => void download(true)}>연결 전 브라우저 서재 백업</button> : <button className="paper-button" type="button" onClick={devices.begin}>이 기기 연결</button>}</div>
      </section>}
    </Paper>
    {candidate && <DiaryDialog title="이 백업으로 서재를 바꿀까요?" close={() => { setCandidate(null); setNotice(""); setError(""); }} busy={busy}>
      <p className="record-dialog-copy">{dates.format(new Date(candidate.backup.exportedAt))} 백업 · 글 {counts.format(candidate.backup.journal.entries.length)}편, 지도 {counts.format(candidate.backup.journal.maps.length)}개, 원고 {counts.format(candidate.backup.drafts.length)}개</p>
      <p className="record-dialog-copy">현재 서재의 글 {counts.format(candidate.current.snapshot.journal.entries.length)}편과 지도 {counts.format(candidate.current.snapshot.journal.maps.length)}개를 포함해 원고와 디자인까지 모두 바꿔요. 지금 서재도 남기려면 먼저 백업해 주세요.</p>
      <p role="status">{notice}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="paper-button" type="button" disabled={busy} onClick={() => { setCandidate(null); setError(""); }}>취소</button>
        <button className="paper-button" type="button" disabled={busy} onClick={() => void download()}>현재 서재 백업</button>
        <button className="wax-button" type="button" disabled={busy} onClick={() => void restore()}>{busy ? "처리 중…" : "백업으로 복원"}</button>
      </div>
    </DiaryDialog>}
  </>;
}
