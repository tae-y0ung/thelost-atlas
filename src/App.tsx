import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import type { ReactNode } from "react";
import { diaryTitle } from "./content";
import { Icon } from "./diary/parts";
import { JournalProvider, useJournal } from "./diary/JournalContext";
import { dayKey, dayLabel } from "./diary/journal";
import { DesignProvider } from "./diary/DesignContext";
import { useDesign } from "./diary/useDesign";
import { designStyle } from "./diary/designPreferences";
import { DeviceGate } from "./diary/DeviceGate";
import "./diary/design-tokens.css";
import "./diary/diary.css";

const navigation = [
  { to: "/", icon: "home", name: "서재 홈", short: "서재 홈" },
  { to: "/write", icon: "pen", name: "오늘의 글쓰기", short: "글쓰기" },
  { to: "/map", icon: "map", name: "기록 지도", short: "기록 지도" },
  { to: "/maps", icon: "layers", name: "지도 보관함", short: "지도 보관함" },
  { to: "/records", icon: "book", name: "기록 보관함", short: "기록 보관함" },
  { to: "/favorites", icon: "flag", name: "즐겨찾기", short: "즐겨찾기" },
  { to: "/calendar", icon: "calendar", name: "작성 달력", short: "작성 달력" },
  { to: "/stats", icon: "chart", name: "글쓰기 통계", short: "글쓰기 통계" },
  { to: "/settings", icon: "settings", name: "설정", short: "설정" },
] as const;

export default function App() {
  return <DeviceGate>{(status) => <DesignProvider><JournalProvider><DiaryShell status={status} /></JournalProvider></DesignProvider>}</DeviceGate>;
}

function DiaryShell({ status }: { status: ReactNode }) {
  const { pathname } = useLocation();
  const { releaseDay } = useJournal();
  const { preferences } = useDesign();
  const current = navigation.find((item) => item.to === pathname || (item.to === "/maps" && pathname.startsWith("/maps/"))) ?? navigation[0];
  return (
    <div className="diary-app" data-font={preferences.font ?? "original"} data-layout={preferences.layout ?? "auto"} style={designStyle(preferences)}>
      <a className="diary-skip" href="#diary-main">본문으로 건너뛰기</a>
      <aside className="diary-sidebar">
        <Link to="/" className="diary-brand">
          <span className="brand-emblem"><Icon name="pen" size={23}/></span>
          <span><strong lang="en" translate="no">{diaryTitle}</strong><small>나만의 글쓰기 서재</small></span>
        </Link>
        <nav aria-label="서재 메뉴">
          <span className="nav-title" aria-hidden="true">서재 차례</span>
          {navigation.map(({ to, icon, name, short }) => <NavLink end={to !== "/maps"} to={to} key={to} aria-label={name}>
            <Icon name={icon}/><span className="nav-long">{name}</span><span className="nav-short" aria-hidden="true">{short}</span>
          </NavLink>)}
        </nav>
        <div className="sidebar-note"><Icon name="spark" size={15}/><p>한 문장씩 쌓아 그리는<br/> 나만의 보물 지도</p></div>
      </aside>
      <div className="diary-desk">
        <header className="diary-topbar"><span><Icon name="book" size={16}/> 나의 서재 <b aria-hidden="true">/</b> <strong>{current.name}</strong></span><span className="desk-date"><Icon name="calendar" size={16}/><time dateTime={dayKey(releaseDay)} aria-label={`글쓰기 날짜 ${dayLabel(releaseDay)}`}>{dayLabel(releaseDay)}</time><small>글쓰기 날짜</small></span></header>
        <main id="diary-main" className="diary-main" tabIndex={-1}>{status}<Outlet /></main>
      </div>
      <ScrollRestoration />
    </div>
  );
}
