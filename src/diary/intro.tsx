import { Icon } from "./parts";

export function Intro({ title, copy }: { title: string; copy?: string }) {
  return <header className="page-intro"><div><p className="intro-label"><Icon name="spark" size={14}/> 나만의 글쓰기 서재</p><h1>{title}</h1>{copy && <p className="intro-copy">{copy}</p>}</div></header>;
}

export function JournalNotice({ unavailable }: { unavailable: boolean }) {
  return unavailable
    ? <p className="form-error" role="alert">이 브라우저의 저장 공간을 열 수 없어요. 사이트 데이터 저장을 허용한 뒤 다시 열어 주세요.</p>
    : <p role="status">서재를 여는 중…</p>;
}
