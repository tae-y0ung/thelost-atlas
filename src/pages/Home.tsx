import { Link } from "react-router";
import { diaryTitle } from "../content";
import { Atlas } from "../diary/Atlas";
import { Flourish, Icon, Paper, Quill } from "../diary/parts";
import { useJournal } from "../diary/JournalContext";
import { dayKey, wordFor } from "../diary/journal";
import { countFormat, currentStreak } from "../diary/habits";

export default function Home() {
  const { journal, releaseDay, unavailable } = useJournal();
  const entries = journal?.entries ?? [];
  const word = journal && wordFor(journal, releaseDay);
  const entry = entries.find((item) => item.id === dayKey(releaseDay));
  const streak = currentStreak(entries, releaseDay);
  const map = journal?.maps.find((item) => item.id === entries.at(-1)?.map) ?? journal?.maps[0];
  const mapEntries = entries.filter((item) => item.map === map?.id);
  const mapLink = map ? `/map?view=${map.id}` : "/map";
  return (
    <>
      <header className="page-intro home-intro">
        <div><p className="intro-label"><Icon name="spark" size={14}/> 매일 한 단어, 한 편의 글</p><h1 lang="en" translate="no">{diaryTitle}</h1><p className="intro-copy">오늘의 단어에서 시작한 이야기를 나만의 지도에 남겨요.</p></div>
        <span className="desk-tag"><Icon name="lock" size={15}/> 개인 서재</span>
      </header>
      <div className="home-spread">
        <Paper className="daily-paper">
          <div className="daily-content">
            <span className="ink-tag"><i/> {word ? "공개됨" : "공개 대기"}</span>
            <h2>오늘의 키워드</h2>
            <Flourish />
            <p className="daily-word">{word ?? "—"}</p>
            <p className="daily-prompt">{unavailable ? "브라우저에서 서재를 열 수 없어요." : <>이 단어를 보고 가장 먼저 무엇이 떠올랐나요?<br/>그곳에서 시작해 한 줄 적어 보세요.</>}</p>
            <Link className="wax-button" to={entry ? `/records?entry=${entry.id}` : "/write"}><Icon name="pen" size={18}/> {entry ? "오늘 쓴 글 펼치기" : "오늘의 글쓰기"} <Icon name="arrow" size={16}/></Link>
            <div className="daily-meta"><span><Icon name="clock" size={15}/> 매일 오후 6시 공개</span><span><i/> {entry ? "오늘의 글을 썼어요" : "아직 쓰지 않았어요"}</span></div>
          </div>
          <Quill />
        </Paper>
        <Paper className="map-paper">
          <header className="map-heading"><span className="ink-icon"><Icon name="map" size={20}/></span><div><p>나의 기록 지도</p><h2>{map?.name ?? "기록 지도"}</h2></div></header>
          <Link to={mapLink} className="map-frame home-map" aria-label={map ? `${map.name} 기록 지도 열기` : "기록 지도 열기"}>
            <Atlas variant={map?.id} />
            {mapEntries.map((item) => <span aria-hidden="true" className="wax-marker" style={{ left: `${item.x}%`, top: `${item.y}%` }} key={item.id}><Icon name="spark" size={11}/></span>)}
          </Link>
          <footer className="map-footer"><span><i/> 기록 {mapEntries.length}편</span><Link to={mapLink} className="ink-link">지도 펼치기 <Icon name="arrow" size={16}/></Link></footer>
        </Paper>
      </div>
      {journal && <section className="streak-strip" aria-labelledby="streak-title">
        <span className="streak-seal"><Icon name="pen" size={22}/></span><div><h2 id="streak-title">연속 작성 <strong>{countFormat.format(streak)}일</strong></h2><p>{streak && !entry ? "어제까지 이어 온 기록이에요." : "한국 시간 오후 6시를 기준으로 세어요."}</p></div><Link className="gold-link" to="/calendar">작성 달력 <Icon name="arrow" size={16}/></Link>
      </section>}
      <section className="recent-ledger" aria-labelledby="recent-title">
        <header><div><p className="intro-label">서재의 작은 흔적</p><h2 id="recent-title">최근에 남긴 기록</h2></div><Link to="/records" className="gold-link">기록 보관함 <Icon name="arrow" size={16}/></Link></header>
        {entries.length ? <ul>{entries.slice(-3).reverse().map((item) => <li key={item.id}><Link to={`/records?entry=${item.id}`}><span className="ledger-icon"><Icon name="book" size={17}/></span><span><small>{item.date}</small><strong>{item.word}</strong></span><Icon name="arrow" size={15}/></Link></li>)}</ul> : <p className="ledger-empty">첫 글을 저장하면 이곳에 남아요.</p>}
      </section>
    </>
  );
}
