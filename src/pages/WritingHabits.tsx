import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { useJournal } from "../diary/JournalContext";
import { countFormat, currentStreak, firstMonth, lastMonth, monthFromKey, monthInfo, yearCounts } from "../diary/habits";
import { Intro, JournalNotice } from "../diary/intro";
import { dayKey, dayLabel } from "../diary/journal";
import { Icon, Paper } from "../diary/parts";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

function useMonth() {
  const { releaseDay } = useJournal();
  const [params, setParams] = useSearchParams();
  const serial = monthFromKey(params.get("month")) ?? monthFromKey(dayKey(releaseDay).slice(0, 7)) ?? firstMonth;
  return { serial, releaseDay, month: monthInfo(serial), change: (by: number) => {
    const next = Math.min(lastMonth, Math.max(firstMonth, serial + by));
    if (next !== serial) setParams({ month: monthInfo(next).key }, { preventScrollReset: true });
  } };
}

function MonthPicker({ selected }: { selected: ReturnType<typeof useMonth> }) {
  return <div className="month-picker">
    <button className="paper-button" type="button" aria-label="이전 달" disabled={selected.serial === firstMonth} onClick={() => selected.change(-1)}><span className="back-arrow"><Icon name="arrow" size={19}/></span></button>
    <h2 aria-live="polite">{selected.month.label}</h2>
    <button className="paper-button" type="button" aria-label="다음 달" disabled={selected.serial === lastMonth} onClick={() => selected.change(1)}><Icon name="arrow" size={19}/></button>
  </div>;
}

export function WritingCalendar() {
  const { journal, unavailable } = useJournal();
  const selected = useMonth();
  const { month, releaseDay } = selected;
  const entries = journal?.entries ?? [];
  const written = new Map(entries.filter((entry) => entry.id.startsWith(`${month.key}-`)).map((entry) => [entry.id, entry]));
  const weeks = Math.ceil((month.weekday + month.days) / 7);
  return <>
    <Intro title="작성 달력" copy="글을 남긴 날마다 찍힌 봉인을 눌러 그날의 기록을 펼쳐 보세요." />
    <Paper className="habits-paper calendar-paper">
      <MonthPicker selected={selected} />
      {!journal || unavailable ? <JournalNotice unavailable={unavailable} /> : <>
        <div className="calendar-legend"><span><i className="calendar-dot"/> 글을 쓴 날</span><span><i className="calendar-today-mark"/> 오늘의 글쓰기 날짜</span><strong>이달 {countFormat.format(written.size)}편</strong></div>
        <table className="writing-calendar">
          <caption className="book-sr">{month.label} 작성 달력</caption>
          <thead><tr>{weekdays.map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead>
          <tbody>{Array.from({ length: weeks }, (_, week) => <tr key={week}>{weekdays.map((weekday, column) => {
            const number = week * 7 + column - month.weekday + 1;
            if (number < 1 || number > month.days) return <td className="calendar-blank" key={weekday} />;
            const index = month.startDay + number - 1;
            const date = dayKey(index);
            const entry = written.get(date);
            const today = index === releaseDay;
            return <td key={weekday}>
              {entry ? <Link className="calendar-day has-writing" to={`/records?entry=${entry.id}`} aria-current={today ? "date" : undefined} aria-label={`${dayLabel(index)} ${entry.word} 기록 읽기`}><span>{number}</span><span className="calendar-stamp"><Icon name="spark" size={14}/></span><small>{entry.word}</small></Link>
              : <span className="calendar-day" aria-current={today ? "date" : undefined}>{number}</span>}
            </td>;
          })}</tr>)}</tbody>
        </table>
        {written.size === 0 && <p className="calendar-empty">이달에는 아직 저장한 글이 없어요.</p>}
        <footer className="habits-footer"><p>한국 시간 오후 6시부터 다음 날 오후 6시 전까지를 하루로 세어요.</p><Link className="ink-link" to={`/stats?month=${month.key}`}>이달 통계 보기 <Icon name="arrow" size={16}/></Link></footer>
      </>}
    </Paper>
  </>;
}

export function WritingStats() {
  const { journal, unavailable } = useJournal();
  const selected = useMonth();
  const { month, releaseDay } = selected;
  const entries = journal?.entries;
  const rows = useMemo(() => yearCounts(entries ?? [], month.year), [entries, month.year]);
  const picked = rows[month.month];
  const maxEntries = Math.max(1, ...rows.map((row) => row.entries));
  const maxCharacters = Math.max(1, ...rows.map((row) => row.characters));
  return <>
    <Intro title="글쓰기 통계" copy="한 달 동안 얼마나 꾸준히 쓰고, 얼마나 많은 문장을 남겼는지 살펴보세요." />
    <Paper className="habits-paper stats-paper">
      <MonthPicker selected={selected} />
      {!journal || unavailable ? <JournalNotice unavailable={unavailable} /> : <>
        <dl className="stats-summary">
          <div><dt>이달 작성 편수</dt><dd>{countFormat.format(picked.entries)}<small>편</small></dd></div>
          <div><dt>이달 작성 글자 수</dt><dd>{countFormat.format(picked.characters)}<small>자</small></dd></div>
          <div><dt>현재 연속 작성</dt><dd>{countFormat.format(currentStreak(journal.entries, releaseDay))}<small>일</small></dd></div>
        </dl>
        <header className="stat-ledger-heading"><h3>{month.year}년 월별 기록</h3><Link className="ink-link" to={`/calendar?month=${month.key}`}>이달 달력 보기 <Icon name="arrow" size={16}/></Link></header>
        <table className="stats-ledger">
          <caption className="book-sr">{month.year}년 월별 작성 통계</caption>
          <thead><tr><th scope="col">월</th><th scope="col">작성 편수</th><th scope="col">글자 수</th></tr></thead>
          <tbody>{rows.map((row, index) => <tr key={index} className={index === month.month ? "selected-month" : undefined}>
            <th scope="row"><Link to={`/stats?month=${monthInfo(month.year * 12 + index).key}`} preventScrollReset aria-current={index === month.month ? "true" : undefined}>{index + 1}월</Link></th>
            <td><figure className="stat-value"><span className="stat-bar" aria-hidden="true"><i style={{ width: `${100 * row.entries / maxEntries}%` }}/></span><figcaption>{countFormat.format(row.entries)}편</figcaption></figure></td>
            <td><figure className="stat-value"><span className="stat-bar is-ink" aria-hidden="true"><i style={{ width: `${100 * row.characters / maxCharacters}%` }}/></span><figcaption>{countFormat.format(row.characters)}자</figcaption></figure></td>
          </tr>)}</tbody>
        </table>
        <footer className="habits-footer"><p>글자 수는 공백을 포함해 세어요. 글쓰기 날짜는 한국 시간 오후 6시에 바뀌어요.</p></footer>
      </>}
    </Paper>
  </>;
}
