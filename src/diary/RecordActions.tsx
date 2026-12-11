import { useState, type FormEvent } from "react";
import { useJournal } from "./JournalContext";
import { countCharacters, minimum, type Entry } from "./journal";
import { DiaryDialog } from "./DiaryDialog";
import { Icon } from "./parts";
import { deleteEntry, editEntry, JournalError, setEntryFavorite } from "./storage";

export type ExitMessage = "글을 삭제했어요." | "깃발을 뺐어요.";

export function RecordActions({ entry, onExit }: { entry: Entry; onExit: (message: ExitMessage) => void }) {
  const { accept } = useJournal();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function favorite() {
    if (busy) return;
    setBusy(true);
    setError("");
    const mark = !entry.favorite;
    try {
      accept(await setEntryFavorite(entry.id, mark));
      setStatus(mark ? "글에 깃발을 꽂았어요." : "깃발을 뺐어요.");
      if (!mark) onExit("깃발을 뺐어요.");
    } catch (cause) {
      setError(cause instanceof JournalError ? cause.message : "깃발 표시를 바꾸지 못했어요. 다시 시도해 주세요.");
    } finally { setBusy(false); }
  }

  return <>
    <div className="book-record-actions" aria-label="글 관리" role="group">
      <button className={`quiet-icon${entry.favorite ? " record-flagged" : ""}`} aria-label={entry.favorite ? "깃발 빼기" : "깃발 꽂기"} title={entry.favorite ? "깃발 빼기" : "깃발 꽂기"} disabled={busy} type="button" onClick={() => void favorite()}><Icon name="flag" size={18}/></button>
      <button className="record-text-action" type="button" onClick={() => setDialog("edit")}>글 수정</button>
      <button className="record-text-action record-danger" type="button" onClick={() => setDialog("delete")}>글 삭제</button>
    </div>
    <p className="record-action-status" role="status">{status}</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    {dialog === "edit" && <EditRecord entry={entry} close={() => setDialog(null)} saved={() => { setDialog(null); setStatus("수정한 글을 저장했어요."); }} />}
    {dialog === "delete" && <ConfirmDelete entry={entry} close={() => setDialog(null)} deleted={() => { setDialog(null); onExit("글을 삭제했어요."); }} />}
  </>;
}

function EditRecord({ entry, close, saved }: { entry: Entry; close: () => void; saved: () => void }) {
  const { accept } = useJournal();
  const [original] = useState(entry.body);
  const [body, setBody] = useState(original);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const length = countCharacters(body);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || length < minimum || body === original) return;
    setBusy(true);
    setError("");
    try { accept(await editEntry(entry.id, original, body)); saved(); }
    catch (cause) { setError(cause instanceof JournalError ? cause.message : "글을 수정하지 못했어요. 다시 시도해 주세요."); setBusy(false); }
  }

  return <DiaryDialog title="글 수정" busy={busy} close={close}>
    <form onSubmit={submit}>
      <p className="record-dialog-copy">{entry.word} · 본문을 바꿔도 키워드와 날짜, 지도 봉인은 그대로예요.</p>
      <label className="field-label" htmlFor="edit-record-body">나의 이야기</label>
      <textarea className="writing-lines" id="edit-record-body" name="body" autoComplete="off" value={body} readOnly={busy} onChange={(event) => setBody(event.target.value)} aria-describedby="edit-record-count" />
      <p className="writing-count" id="edit-record-count">{length} / 최소 {minimum}자 (공백 포함)</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="wax-button" disabled={busy || length < minimum || body === original}>{busy ? "저장 중…" : "수정한 글 저장"}</button><button className="paper-button" type="button" disabled={busy} onClick={close}>취소</button></div>
    </form>
  </DiaryDialog>;
}

function ConfirmDelete({ entry, close, deleted }: { entry: Entry; close: () => void; deleted: () => void }) {
  const { accept } = useJournal();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (busy) return;
    setBusy(true);
    try { accept(await deleteEntry(entry.id)); deleted(); }
    catch (cause) { setError(cause instanceof JournalError ? cause.message : "글을 삭제하지 못했어요. 다시 시도해 주세요."); setBusy(false); }
  }

  return <DiaryDialog title="이 글을 삭제할까요?" busy={busy} close={close}>
    <p className="record-dialog-copy">‘{entry.word}’ 글과 지도에 찍힌 봉인이 사라져요. 삭제한 글은 되돌릴 수 없어요.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions"><button className="paper-button" type="button" disabled={busy} onClick={close}>취소</button><button className="wax-button" type="button" disabled={busy} onClick={() => void remove()}>{busy ? "삭제 중…" : "글 삭제"}</button></div>
  </DiaryDialog>;
}
