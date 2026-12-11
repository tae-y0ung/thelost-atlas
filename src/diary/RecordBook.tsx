import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { Icon } from "./parts";
import type { Entry, JournalMap } from "./journal";
import { RecordActions, type ExitMessage } from "./RecordActions";
import { BookPage, BookSpread } from "./BookSpread";

export function RecordBook({ entries, index, maps, listPath, onOpen, onExit }: {
  entries: Entry[]; index: number; maps: JournalMap[]; listPath: string; onOpen: (id: string) => void; onExit: (message: ExitMessage) => void;
}) {
  const reader = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [turn, setTurn] = useState<{ to: string; direction: "next" | "previous" } | null>(null);
  const entry = entries[index];
  const map = maps.find((item) => item.id === entry.map);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const section = reader.current;
    if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: "start", behavior: "instant" });
  }, [entry.id]);

  function flip(step: -1 | 1) {
    const next = entries[index + step];
    if (!next) return;
    setTurn(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : {
      to: next.id, direction: step === 1 ? "next" : "previous",
    });
    onOpen(next.id);
  }

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest("dialog")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (window.getSelection()?.toString()) return;
    event.preventDefault();
    flip(event.key === "ArrowRight" ? 1 : -1);
  }

  return <section className="record-reader" ref={reader} aria-label="기록 읽기" onKeyDown={handleKeys}>
    <div className="record-book-toolbar"><Link to={listPath} className="gold-link"><span className="back-arrow"><Icon name="arrow" size={16}/></span> 목록으로</Link><span>날짜순으로 읽기</span></div>
    <BookSpread>
      <BookPage record={entry} mapName={map?.name} headingRef={heading} footer={map && <Link className="ink-link" to={`/map?view=${entry.map}&pin=${entry.id}`}>지도에서 보기 <Icon name="arrow" size={16}/></Link>}>
        <RecordActions key={entry.id} entry={entry} onExit={onExit} />
      </BookPage>
      {turn?.to === entry.id && <div key={turn.to} className={`book-flip turn-${turn.direction}`} aria-hidden="true" onAnimationEnd={() => setTurn((current) => current === turn ? null : current)}><div className="book-flip-front" /><div className="book-flip-back" /></div>}
    </BookSpread>
    <nav className="book-pagination" aria-label="책장 넘기기">
      <button className="book-control" type="button" disabled={index === 0} onClick={() => flip(-1)}><span className="back-arrow"><Icon name="arrow" size={17}/></span> 이전 기록</button>
      <span className="book-count" aria-live="polite" aria-atomic="true"><span className="book-sr">{entry.word}, </span>{index + 1} / {entries.length}</span>
      <button className="book-control" type="button" disabled={index + 1 === entries.length} onClick={() => flip(1)}>다음 기록 <Icon name="arrow" size={17}/></button>
    </nav>
  </section>;
}
