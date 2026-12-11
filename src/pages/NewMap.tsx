import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Atlas } from "../diary/Atlas";
import { useJournal } from "../diary/JournalContext";
import { Intro, JournalNotice } from "../diary/intro";
import { nameLimit, noteLimit } from "../diary/journal";
import { Icon, Paper } from "../diary/parts";
import { JournalError, addMap } from "../diary/storage";

export function NewMap() {
  const { journal, unavailable, accept } = useJournal();
  const navigate = useNavigate();
  const [id] = useState(() => Array.from(crypto.getRandomValues(new Uint32Array(4)), (bits) => bits.toString(16).padStart(8, "0")).join(""));
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!journal || !name.trim() || busy || unavailable) return;
    const note = String(new FormData(event.currentTarget).get("note") ?? "");
    setBusy(true);
    setError("");
    try {
      accept(await addMap(id, name, note));
      void navigate("/maps", { replace: true, state: { newMap: id } });
    } catch (cause) {
      setError(cause instanceof JournalError ? cause.message : "지도를 만들지 못했어요. 다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return <>
    <Intro title="새 지도 만들기" copy="새로운 글들을 모아 둘 지도에 이름을 붙여 보세요." />
    <Paper className="new-map-paper">
      <figure><div className="map-frame collection-map"><Atlas variant={id}/></div><figcaption>새 지도의 지형 미리보기</figcaption></figure>
      {journal && !unavailable ? <form className="map-editor" onSubmit={submit}>
        <label htmlFor="new-map-name" className="field-label">지도 이름 <span aria-hidden="true">*</span></label>
        <input id="new-map-name" className="diary-field" name="name" type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="예: 바람의 항구…" autoComplete="off" maxLength={nameLimit} required readOnly={busy} />
        <label htmlFor="new-map-note" className="field-label">한 줄 설명 <small>(선택)</small></label>
        <input id="new-map-note" className="diary-field" name="note" type="text" placeholder="어떤 글을 모아 둘지 적어 보세요…" autoComplete="off" maxLength={noteLimit} readOnly={busy} />
        <div className="form-actions"><button className="wax-button" disabled={busy || !name.trim()}><Icon name="plus" size={17}/>{busy ? "만드는 중…" : "지도 만들기"}</button><Link className="ink-link" to="/maps">보관함으로 돌아가기</Link></div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form> : <JournalNotice unavailable={unavailable} />}
    </Paper>
  </>;
}
