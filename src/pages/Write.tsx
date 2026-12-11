import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useJournal } from "../diary/JournalContext";
import { countCharacters, dayKey, dayLabel, minimum, wordFor, type Draft } from "../diary/journal";
import { addEntry, JournalError, loadDraft, storeDraft } from "../diary/storage";
import { Flourish, Icon, Paper, Quill } from "../diary/parts";
import { Intro, JournalNotice } from "../diary/intro";
import { linkedWorkspace, workspaceReloaded } from "../diary/linkedWorkspace";

export function Write() {
  const { journal, releaseDay, unavailable } = useJournal();
  const id = dayKey(releaseDay);
  const word = journal && wordFor(journal, releaseDay);
  const entry = journal?.entries.find((item) => item.id === id);
  const map = entry && journal?.maps.find((item) => item.id === entry.map);
  return <>
    <Intro title="오늘의 글쓰기" copy="하루에 한 편씩, 오늘의 단어가 데려가는 곳으로 글을 써요." />
    <Paper className="writing-paper">
      <header className="writing-header"><p>글쓰기 날짜 · {dayLabel(releaseDay)}</p><p>한국 시간 오후 6시에 새 날이 열려요.</p><h2>{word ?? "—"}</h2><Flourish /></header>
      {!journal || unavailable ? <JournalNotice unavailable={unavailable} /> : entry ?
        <div className="written-panel"><h3 role="status">오늘의 글을 저장했어요</h3><p>‘{map?.name ?? "기록 지도"}’에 이 글의 봉인이 생겼어요.</p><div className="form-actions"><Link className="wax-button" to={`/records?entry=${entry.id}`}><Icon name="book" size={17}/> 저장한 글 보기</Link><Link className="ink-link" to={`/map?view=${entry.map}&pin=${entry.id}`}>지도에서 보기 <Icon name="arrow" size={16}/></Link></div></div> :
        word ? <DraftEditor key={id} id={id} index={releaseDay} /> : <p className="written-panel">이 날짜에는 열린 키워드가 없어요. 기기의 날짜와 시간을 확인해 주세요.</p>}
      <Quill />
    </Paper>
  </>;
}

function DraftEditor({ id, index }: { id: string; index: number }) {
  const { journal, accept } = useJournal();
  const maps = journal?.maps ?? [];
  const [draft, setDraft] = useState<Draft>();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);

  useEffect(() => {
    let disposed = false;
    const empty = { body: "", map: "" };
    const reload = () => { void loadDraft(id).then((value) => {
      if (!disposed) { setDraft(value ?? empty); setNotice(value?.body ? "임시 저장한 글을 불러왔어요." : ""); }
    }, () => {
      if (!disposed) { setDraft(empty); setError("임시 저장한 글을 불러오지 못했어요."); }
    }); };
    reload();
    window.addEventListener(workspaceReloaded, reload);
    return () => { disposed = true; window.removeEventListener(workspaceReloaded, reload); };
  }, [id]);

  function update(next: Draft) {
    setDraft(next);
    setError("");
    const version = ++revision.current;
    void storeDraft(id, next).then(() => {
      if (revision.current === version) setNotice(next.body ? linkedWorkspace.current ? "임시 원고를 바꿨어요. 동기화 상태는 서재 상단에 표시돼요." : "이 브라우저에 임시 저장했어요." : "");
    }, () => {
      if (revision.current === version) { setNotice(""); setError("임시 저장하지 못했어요. 화면을 닫기 전에 본문을 복사해 두세요."); }
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !canSave || busy) return;
    setBusy(true);
    setError("");
    try { accept(await addEntry(index, draft)); }
    catch (cause) { setError(cause instanceof JournalError ? cause.message : "글을 저장하지 못했어요. 본문을 복사해 두고 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  if (!draft) return <p role="status">원고를 불러오고 있어요…</p>;
  const length = countCharacters(draft.body);
  const canSave = length >= minimum && maps.some((map) => map.id === draft.map);
  return <form onSubmit={save}>
    <label className="field-label" htmlFor="draft-body">나의 이야기</label>
    <textarea className="writing-lines" id="draft-body" name="draft" autoComplete="off" placeholder="이곳에서 오늘의 첫 문장을 시작해요…" value={draft.body} onChange={(event) => update({ ...draft, body: event.target.value })} readOnly={busy} aria-describedby="writing-note writing-length" />
    <div className="draft-controls">
      <div><label className="field-label" htmlFor="destination-map">저장할 지도</label><select className="diary-field" id="destination-map" name="map" required value={draft.map} disabled={busy} onChange={(event) => update({ ...draft, map: event.target.value })}><option value="" disabled>지도를 선택해 주세요</option>{maps.map((map) => <option key={map.id} value={map.id}>{map.name}</option>)}</select></div>
      <p id="writing-length" className="writing-count"><strong>{length}</strong> / 최소 {minimum}자</p>
    </div>
    <div className="writing-footer"><p id="writing-note">공백을 포함해 50자 이상 쓰고 지도를 고르면 저장할 수 있어요.</p><button className="wax-button" disabled={busy || !canSave}><Icon name="pen" size={17}/> {busy ? "저장 중…" : "글 저장"}</button></div>
    <p className="draft-status" role="status">{notice}</p>
    {error && <p className="form-error" role="alert">{error}</p>}
  </form>;
}
