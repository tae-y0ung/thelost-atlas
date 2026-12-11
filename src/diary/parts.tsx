import type { ReactNode } from "react";

const strokes = {
  home: <><path d="m3 11 9-7 9 7M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></>,
  pen: <><path d="M4 21c4-5 8-10 13-14M6 18C2 9 13 3 21 3c0 8-4 16-15 15Z"/><path d="m10 13 5 1m-1-5 4 1"/></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/></>,
  layers: <><path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5"/></>,
  book: <><path d="M5 4h14v16H7a2 2 0 0 1-2-2V4Zm0 13h14M9 8h6m-6 4h5"/></>,
  arrow: <path d="M4 12h15m-5-5 5 5-5 5"/>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,
  calendar: <><rect x="4" y="6" width="16" height="14" rx="1"/><path d="M8 3v5m8-5v5M4 10h16"/></>,
  lock: <><rect x="5" y="10" width="14" height="10" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 1v0m0 3v2"/></>,
  spark: <path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>,
  search: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></>,
  plus: <path d="M5 12h14m-7-7v14"/>,
  minus: <path d="M5 12h14"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  flag: <><path d="M5 21V4"/><path className="flag-cloth" d="M5 5c4-5 9 5 14 0v10c-5 5-10-5-14 0Z"/></>,
  settings: <><path d="M4 6h16M4 12h16M4 18h16"/><path d="M8 3v6m8 0v6m-6 0v6"/></>,
  trash: <><path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 4v5m4-5v5"/></>,
  chart: <path d="M4 4v16h16M8 16v-4m4 4V7m4 9v-6m4 6V5"/>,
};

export function Icon({ name, size = 19 }: { name: keyof typeof strokes; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">{strokes[name]}</svg>;
}

export function Paper({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`parchment ${className}`}><div className="paper-edge" aria-hidden="true" />{children}</section>;
}

export function Flourish() {
  return <div className="flourish" aria-hidden="true"><i/><Icon name="spark" size={14}/><i/></div>;
}

export function Quill() {
  return <svg className="quill-art" viewBox="0 0 230 240" aria-hidden="true" fill="none">
    <defs><linearGradient id="quill-ink"><stop stopColor="#321e15"/><stop offset=".28" stopColor="#725038"/><stop offset=".52" stopColor="#3f281a"/><stop offset="1" stopColor="#1c1612"/></linearGradient><linearGradient id="quill-feather" x2="1" y2="1"><stop stopColor="#ac8251"/><stop offset=".5" stopColor="#765036"/><stop offset="1" stopColor="#bb935b"/></linearGradient></defs>
    <ellipse cx="104" cy="217" rx="64" ry="9" fill="#432715" opacity=".19"/>
    <g transform="rotate(-4 135 108)" stroke="#624329" strokeWidth="1.2">
      <path fill="url(#quill-feather)" d="M108 154c-1-22 9-42 18-57l-1 13c10-20 37-56 79-80-8 21-17 36-25 44l6-2c-6 11-20 22-25 27l8-3c-18 26-43 39-60 58Z"/>
      <path stroke="#f4d498" d="M101 175c15-38 42-91 103-145"/>
      <path d="M113 147c12-12 26-16 38-27M120 132c16-10 36-21 49-35m-40 22c14-11 35-19 50-44m-40 29c18-15 34-30 46-48m-61 73c-3-10-1-19 1-26m9 11c-3-13 1-25 5-35m6 19c0-15 6-30 12-37m0 25c4-16 9-26 18-35m-6 22c4-13 15-25 24-33" opacity=".75"/>
      <path d="M97 184c12-36 36-89 98-145" stroke="#50301d" strokeWidth="1.8"/>
    </g>
    <g stroke="#3c281a" strokeWidth="1.6">
      <path d="M84 167v18c-8 4-23 8-26 17l-2 10c2 11 76 12 83 1l-2-11c-4-9-17-13-27-17v-18Z" fill="url(#quill-ink)"/>
      <path d="M58 202c10 8 66 10 79 0m-75 11c13 6 56 7 70 0m-47-31c6 3 18 3 25 0" stroke="#ad8154" opacity=".65"/>
      <ellipse cx="97" cy="169" rx="17" ry="5" fill="#917049"/><ellipse cx="97" cy="169" rx="11" ry="2.5" fill="#2b1b14"/>
      <path d="M74 199c-4 4-5 8-4 13m10-18c-4 6-5 11-4 17m45-16c4 5 5 11 3 17" stroke="#bd965c" opacity=".55"/>
      <path d="M83 202c8 1 17 1 25 0l-1 11c-8 1-16 1-23 0Z" fill="#ad8654"/><path d="m88 207 15 .5" stroke="#654426"/>
    </g>
    <path d="M34 222c10-4 27-7 41-4m45 8c13-2 28-3 39-1m-110 4c9-2 17-2 26-1" stroke="#86603d" opacity=".65"/>
  </svg>;
}
