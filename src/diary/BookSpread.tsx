import { useId, type ReactNode, type Ref } from "react";

export function BookSpread({ children }: { children: ReactNode }) {
  return <div className="book-frame"><div className="record-book">
    <div className="book-blank" aria-hidden="true" />
    {children}
  </div></div>;
}

export function BookPage({ record, mapName, headingRef, children, footer }: {
  record: { id: string; date: string; word: string; body: string };
  mapName?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const title = useId();
  return <article className="book-writing" aria-labelledby={title}>
    <header className="book-record-head">
      <p><time dateTime={record.date}>{record.date}</time>{mapName && <> <span aria-hidden="true">·</span> {mapName}</>}</p>
      {record.date !== record.id && <p>글쓰기 날짜 · {record.id}</p>}
      <div className="book-title-row"><h2 id={title} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{record.word}</h2>{children}</div>
    </header>
    <p className="book-body">{record.body}</p>
    {footer}
  </article>;
}
