import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Intro, JournalNotice } from "../diary/intro";
import { useJournal } from "../diary/JournalContext";
import { Icon, Paper } from "../diary/parts";
import { RecordBook } from "../diary/RecordBook";
import type { ExitMessage } from "../diary/RecordActions";
import { newestFirst, orderedFavorites } from "../diary/journal";
import { JournalError, moveFavorite } from "../diary/storage";

export function Records() { return <RecordShelf shelf="records" />; }
export function Favorites() { return <RecordShelf shelf="favorites" />; }

const shelves = {
  records: { path: "/records", title: "기록 보관함", copy: "지나온 단어와 그날 남긴 문장을 다시 읽어 보세요.", list: "서재의 글", empty: "아직 저장한 글이 없어요.", next: "/write", nextLabel: "첫 글 쓰기", icon: "book" },
  favorites: { path: "/favorites", title: "즐겨찾기", copy: undefined, list: undefined, empty: "즐겨찾기가 비어 있어요.", next: "/records", nextLabel: "기록 보관함으로", icon: "flag" },
} as const;

type Sort = "date" | "title" | "manual";
const orderKey = "the-lost-atlas:favorite-sort:v1";
const titleOrder = new Intl.Collator("ko-KR");
function initialSort(): Sort {
  try {
    const value = localStorage.getItem(orderKey);
    if (value === "title" || value === "manual") return value;
  } catch { /* Date order is also the fallback when preferences cannot be saved. */ }
  return "date";
}

function RecordShelf({ shelf }: { shelf: keyof typeof shelves }) {
  const { journal, unavailable, accept } = useJournal();
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState("");
  const [sort, setSort] = useState(initialSort);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");
  const active = params.get("entry");
  const copy = shelves[shelf];
  const favorites = shelf === "favorites";
  const manual = favorites && sort === "manual";
  const entries = journal && manual ? orderedFavorites(journal) : (journal?.entries ?? []).filter((entry) => !favorites || entry.favorite)
    .sort((a, b) => (favorites && sort === "title" ? titleOrder.compare(a.word, b.word) : 0) || newestFirst(a, b));
  const selected = entries.findIndex((item) => item.id === active);

  function chooseSort(value: Sort) {
    setSort(value);
    setNotice("");
    setError("");
    try { localStorage.setItem(orderKey, value); } catch { /* Keep the selected mode for this visit. */ }
  }

  async function move(id: string, title: string, direction: -1 | 1) {
    if (moving) return;
    setMoving(true); setError(""); setNotice("");
    try {
      const next = await moveFavorite(id, direction);
      accept(next);
      setNotice(`‘${title}’을 ${orderedFavorites(next).findIndex((entry) => entry.id === id) + 1}번째로 옮겼어요.`);
    } catch (cause) { setError(cause instanceof JournalError ? cause.message : "순서를 저장하지 못했어요. 다시 시도해 주세요."); }
    finally { setMoving(false); }
  }

  function leaveRecord(message: ExitMessage) {
    if (shelf === "records" && message === "깃발을 뺐어요.") return;
    setNotice(message);
    setParams({}, { replace: true });
  }

  return <>
    <Intro title={copy.title} copy={copy.copy} />
    {journal && selected >= 0 ? <RecordBook entries={entries} index={selected} maps={journal.maps} listPath={copy.path} onOpen={(id) => setParams({ entry: id }, { preventScrollReset: true })} onExit={leaveRecord} /> : <Paper className="records-paper">
      {favorites ? <header className="sheet-header favorite-toolbar"><span className="ink-tag"><i/> {entries.length}편</span><div><label className="field-label" htmlFor="favorite-sort">정렬 기준</label><select className="diary-field" id="favorite-sort" name="favorite-sort" value={sort} disabled={moving} onChange={(event) => chooseSort(event.target.value as Sort)}><option value="date">날짜순</option><option value="title">제목 ㄱ-ㅎ 순</option><option value="manual">자유정렬</option></select></div></header> : <header className="sheet-header"><div><p className="field-label">글쓰기 날짜순</p><h2>{copy.list}</h2></div><span className="ink-tag"><i/> {entries.length}편</span></header>}
      <p className={favorites ? "book-sr" : "notice-line"} role="status">{notice}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {journal && active && !notice && <p className="form-error">이 목록에서 선택한 글을 찾지 못했어요.</p>}
      {!journal ? <JournalNotice unavailable={unavailable} /> : entries.length ? <ul className="records-list">{entries.map((entry, index) => <li key={entry.id} className={manual ? "favorite-sort-row" : undefined}>
        <Link className="record-toggle" to={`${copy.path}?entry=${entry.id}`}><span className={`ink-icon${entry.favorite ? " record-flagged" : ""}`}><Icon name={entry.favorite ? "flag" : copy.icon} size={18}/></span><span><small><time dateTime={entry.id}>{entry.id}</time> · {journal.maps.find((map) => map.id === entry.map)?.name}</small><strong>{entry.word}</strong></span><Icon name="arrow" size={17}/></Link>
        {manual && <div className="favorite-moves">{([-1, 1] as const).map((direction) => {
          const blocked = moving || index + direction < 0 || index + direction >= entries.length;
          const label = direction < 0 ? "위로 이동" : "아래로 이동";
          return <button key={direction} type="button" className="paper-button" aria-label={`${entry.word} (${entry.id}) ${label}`} title={label} aria-disabled={blocked} onClick={() => { if (!blocked) void move(entry.id, entry.word, direction); }}>{direction < 0 ? "↑" : "↓"}</button>;
        })}</div>}
      </li>)}</ul> : <div className="written-panel"><p>{copy.empty}</p><Link className="ink-link" to={copy.next}>{copy.nextLabel} <Icon name="arrow" size={16}/></Link></div>}
    </Paper>}
  </>;
}
