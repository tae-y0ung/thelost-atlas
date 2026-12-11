import { useId, useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Atlas } from "../diary/Atlas";
import { Icon, Paper } from "../diary/parts";
import { Intro, JournalNotice } from "../diary/intro";
import { useJournal } from "../diary/JournalContext";
import { nameLimit, noteLimit, type JournalMap } from "../diary/journal";
import { deleteMap, JournalError, renameMap } from "../diary/storage";
import { DiaryDialog } from "../diary/DiaryDialog";

export function MapView() {
  const { journal, unavailable } = useJournal();
  const [params, setParams] = useSearchParams();
  const [zoom, setZoom] = useState(1);
  const selectedMap = journal?.maps.find((item) => item.id === params.get("view")) ?? journal?.maps[0];
  const map = selectedMap?.id;
  const active = params.get("pin");
  const entries = journal?.entries.filter((entry) => entry.map === map) ?? [];
  const selected = entries.find((entry) => entry.id === active);
  return <>
    <Intro title="기록 지도" copy="지도에 새겨진 봉인을 눌러 그날의 글을 펼쳐 보세요." />
    {!journal || !map ? <Paper className="atlas-sheet"><JournalNotice unavailable={unavailable} /></Paper> : <Paper className="atlas-sheet">
      <header className="sheet-header">
        <div><label className="field-label" htmlFor="select-map">펼쳐 볼 지도</label><select id="select-map" className="diary-field" name="map" value={map} onChange={(event) => { setParams({ view: event.target.value }, { preventScrollReset: true }); setZoom(1); }}>{journal.maps.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
        <div className="zoom-tools" aria-label="지도 확대 및 축소"><button type="button" aria-label="지도 축소" disabled={zoom <= 1} onClick={() => setZoom(zoom - .25)}><Icon name="minus"/></button><output aria-label="지도 배율">{Math.round(100 * zoom)}%</output><button type="button" aria-label="지도 확대" disabled={zoom >= 1.75} onClick={() => setZoom(zoom + .25)}><Icon name="plus"/></button></div>
      </header>
      <div className="map-frame atlas-viewport" role="region" aria-label={selectedMap?.name ?? "기록 지도"} tabIndex={0}>
        <div className="atlas-canvas" style={{ width: `${zoom * 100}%` }}><Atlas variant={map}/>{entries.map((entry) => <button type="button" className="atlas-pin" key={entry.id} aria-label={`${entry.date} ${entry.word} 미리보기`} aria-pressed={active === entry.id} style={{ left: `${entry.x}%`, top: `${entry.y}%` }} onClick={() => setParams(active === entry.id ? { view: map } : { view: map, pin: entry.id }, { preventScrollReset: true })}><span className="wax-marker"><Icon name="spark" size={14}/></span></button>)}</div>
      </div>
      <div className="atlas-caption" aria-live="polite">{selected ? <><div><small>{selected.date}</small><h2>{selected.word}</h2></div><Link to={`/records?entry=${selected.id}`} className="ink-link">글 미리보기 <Icon name="arrow" size={16}/></Link></> : <><span>{entries.length ? `기록 ${entries.length}편` : "아직 이 지도에 남긴 글이 없어요."}</span><Link to="/maps" className="ink-link">지도 보관함 <Icon name="arrow" size={16}/></Link></>}</div>
    </Paper>}
  </>;
}

export function Maps() {
  const { journal, unavailable } = useJournal();
  const { state } = useLocation();
  const [edited, setEdited] = useState<string | null>(null);
  const [removing, setRemoving] = useState<JournalMap | null>(null);
  const [status, setStatus] = useState(state?.newMap ? "새 지도를 만들었어요." : "");
  return <>
    <Intro title="지도 보관함" copy="내 글을 품은 지도들을 한곳에 모아 봐요" />
    <div className="collection-toolbar"><div><p>{journal?.maps.length === 1 ? "지도는 한 개 이상 남겨야 해요." : "지도 이름과 한 줄 설명을 원하는 대로 바꿀 수 있어요."}</p><p role="status">{status}</p></div><Link to="/maps/new" className="wax-button"><Icon name="plus" size={18}/> 새 지도 만들기</Link></div>
    {!journal ? <Paper className="records-paper"><JournalNotice unavailable={unavailable} /></Paper> : <div className="collection-grid">{journal.maps.map((map) => <Paper key={map.id} className="collection-paper">
      <Link to={`/map?view=${map.id}`} className="map-frame collection-map" aria-label={`${map.name} 지도 펼치기`}><Atlas variant={map.id}/></Link>
      <div className="collection-info">
        <small>기록 {journal.entries.filter((entry) => entry.map === map.id).length}편</small>
        <div className="collection-title"><h2>{map.name}</h2>{edited !== map.id && <button type="button" className="quiet-icon" aria-label={`${map.name} 이름과 설명 편집`} title="이름과 설명 편집" onClick={() => { setStatus(""); setEdited(map.id); }}><Icon name="pen" size={17}/></button>}</div>
        {edited === map.id ? <MapEditor key={map.id} map={map} close={() => setEdited(null)} saved={() => { setEdited(null); setStatus("지도 이름과 설명을 저장했어요."); }} /> : <><p>{map.note || "한 줄 설명이 없어요."}</p><div className="form-actions"><Link className="ink-link" to={`/map?view=${map.id}`}>지도 펼치기 <Icon name="arrow" size={16}/></Link><button type="button" className="paper-button map-delete" disabled={journal.maps.length < 2} aria-label={`${map.name} 지도 삭제`} onClick={() => setRemoving(map)}><Icon name="trash" size={16}/> 지도 삭제</button></div></>}
      </div>
    </Paper>)}</div>}
    {journal && removing && <MapRemoval key={removing.id} map={removing} alternatives={journal.maps.filter(({ id }) => id !== removing.id)} count={journal.entries.filter((entry) => entry.map === removing.id).length} close={() => setRemoving(null)} saved={(message) => { setRemoving(null); setStatus(message); }} />}
  </>;
}

function MapRemoval({ map, alternatives, count, close, saved }: { map: JournalMap; alternatives: JournalMap[]; count: number; close: () => void; saved: (message: string) => void }) {
  const { accept } = useJournal();
  const id = useId();
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (count && !target)) return;
    setBusy(true);
    setError("");
    try {
      accept(await deleteMap(map.id, target, count));
      saved(count ? `글 ${count}편을 옮기고 지도를 삭제했어요.` : "지도를 삭제했어요.");
    } catch (cause) { setError(cause instanceof JournalError ? cause.message : "지도를 삭제하지 못했어요. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  return <DiaryDialog title="지도를 삭제할까요?" close={close} busy={busy}>
    <p className="record-dialog-copy"><strong>{map.name}</strong>{count ? `에 있는 글 ${count}편은 다른 지도로 옮겨요. 글과 즐겨찾기는 그대로 남아요.` : " 지도만 삭제해요. 임시 원고가 있다면 내용은 남고 지도 선택만 해제돼요."}</p>
    <form onSubmit={submit}>
      {count > 0 && <><label className="field-label" htmlFor={id}>글을 옮길 지도</label><select id={id} name="destination" className="diary-field" value={target} onChange={(event) => setTarget(event.target.value)} required disabled={busy}><option value="">지도를 골라 주세요</option>{alternatives.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button type="button" className="paper-button" disabled={busy} onClick={close}>취소</button><button className="wax-button" disabled={busy || !alternatives.length || (count > 0 && !target)}>{busy ? "삭제 중…" : count ? "글을 옮기고 지도 삭제" : "지도 삭제"}</button></div>
    </form>
  </DiaryDialog>;
}

function MapEditor({ map, close, saved }: { map: JournalMap; close: () => void; saved: () => void }) {
  const { accept } = useJournal();
  const prefix = useId();
  const [name, setName] = useState(map.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    const note = String(new FormData(event.currentTarget).get("note") ?? "");
    setBusy(true);
    setError("");
    try { accept(await renameMap(map.id, name, note)); saved(); }
    catch (cause) { setError(cause instanceof JournalError ? cause.message : "변경 내용을 저장하지 못했어요. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  return <form className="map-editor" onSubmit={submit}>
    <label htmlFor={`${prefix}-name`} className="field-label">지도 이름 <span aria-hidden="true">*</span></label>
    <input id={`${prefix}-name`} className="diary-field" name="name" type="text" value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" maxLength={nameLimit} required readOnly={busy} />
    <label htmlFor={`${prefix}-note`} className="field-label">한 줄 설명</label>
    <input id={`${prefix}-note`} className="diary-field" name="note" type="text" defaultValue={map.note} autoComplete="off" maxLength={noteLimit} readOnly={busy} />
    <div className="form-actions"><button className="wax-button" disabled={busy || !name.trim()}>{busy ? "저장 중…" : "지도 정보 저장"}</button><button className="paper-button" type="button" disabled={busy} onClick={close}>취소</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
  </form>;
}

export function Missing() {
  return <><Intro title="페이지를 찾지 못했어요" copy="서재 홈으로 돌아가 다른 페이지를 열어 보세요." /><Link className="wax-button" to="/">서재 홈으로 <Icon name="arrow" size={16}/></Link></>;
}
