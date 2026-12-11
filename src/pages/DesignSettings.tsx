import { useEffect, useId, useState } from "react";
import { BookPage, BookSpread } from "../diary/BookSpread";
import { BackupPanel } from "../diary/BackupPanel";
import { useDeviceControls } from "../diary/deviceControls";
import { useDesign } from "../diary/useDesign";
import { DiaryDialog } from "../diary/DiaryDialog";
import { colorFields, contrast, designColor, designSectionIds, designSections, fonts, layouts, samePalette, sectionKeys, sliders, themeColorKeys, themes, type ColorKey, type DesignSection, type SliderKey } from "../diary/designPreferences";
import { Intro } from "../diary/intro";
import { useJournal } from "../diary/JournalContext";
import { Paper } from "../diary/parts";
import "../diary/design-settings.css";

const sample = { id: "2026-01-01", date: "2026-01-01", word: "등불", body: "서재에 작은 등불을 켰다. 지도에 표시한 오래된 길을 따라가다 보니, 어제는 보지 못한 작은 표지가 눈에 들어왔다.\n\n나는 그곳의 이야기를 잊지 않으려고 한 줄을 남겼다." };

export function DesignSettings() {
  const { preferences, reset, storageError } = useDesign();
  const connected = useDeviceControls()?.connected;
  const [section, setSection] = useState<DesignSection>("type");
  const [restoring, setRestoring] = useState<DesignSection | null>(null);
  const [restored, setRestored] = useState(false);
  const heading = designSections[section].label;

  return <>
    <Intro title="디자인 설정" copy="서재의 분위기는 그대로, 쓰고 읽기 편한 모양으로 바꿔 보세요." />
    <Paper className="design-console">
      <header className="design-console-top">
        <div className="design-tabs" role="group" aria-label="설정 항목">
          {designSectionIds.map((id) => <button key={id} type="button" aria-pressed={section === id} aria-controls="design-controls" onClick={() => { setRestored(false); setSection(id); }}>{designSections[id].label}</button>)}
        </div>
      </header>
      <section id="design-controls" className="design-controls" aria-labelledby="design-controls-title" onChange={() => setRestored(false)}>
        <h2 id="design-controls-title" className="book-sr" tabIndex={-1}>{heading}</h2>
        {section === "type" && <TypographySettings />}
        {section === "book" && <BookSettings />}
        {section === "color" && <ColorSettings />}
        {section === "layout" && <LayoutSettings />}
      </section>
      <footer className="design-console-footer">
        <p role="status">{storageError ? "화면에는 반영했지만 설정을 저장하지 못했어요. 브라우저 저장 허용 여부를 확인해 주세요." : restored ? `‘${heading}’ 설정을 기본값으로 되돌렸어요.` : connected ? "변경한 디자인은 연결한 기기에도 반영돼요." : "변경한 디자인은 이 브라우저에 자동으로 저장돼요."}</p>
        <button className="paper-button" type="button" disabled={!sectionKeys(section).some((key) => preferences[key] !== undefined)} onClick={() => setRestoring(section)}>{heading} 기본값으로 복원</button>
      </footer>
    </Paper>
    <BookPreview />
    <BackupPanel />
    {restoring && <DiaryDialog title={`‘${designSections[restoring].label}’ 설정을 복원할까요?`} close={() => setRestoring(null)}>
      <p className="record-dialog-copy">이 항목만 기본값으로 돌아가요. 다른 디자인 설정과 저장한 글, 지도는 그대로 남아요.</p>
      <div className="form-actions"><button className="paper-button" type="button" onClick={() => setRestoring(null)}>취소</button><button className="wax-button" type="button" onClick={() => { reset(restoring); setRestoring(null); setRestored(true); }}>기본값으로 복원</button></div>
    </DiaryDialog>}
  </>;
}

function TypographySettings() {
  const { preferences, change } = useDesign();
  return <>
    <SelectField name="글꼴" options={fonts} value={preferences.font ?? "original"} update={(value) => change("font", value)} />
    <Sliders fields={designSections.type.sliders} />
    <div className="design-field design-editor-sample">
      <p className="field-label">글쓰기 글씨 미리보기</p>
      <p className="writing-lines">오늘의 단어로 첫 문장을 써요.</p>
    </div>
  </>;
}

function BookSettings() {
  return <>
    <p className="design-note">좁은 화면에서는 본문 쪽을 넓게 보여 줘요. 긴 글은 자르지 않고 책 높이가 늘어나요.</p>
    <Sliders fields={designSections.book.sliders} />
    <ColorField field="bookPaper" />
  </>;
}

function ColorSettings() {
  const { preferences, applyPalette } = useDesign();
  const matches = themes.find((theme) => samePalette(preferences, theme.colors));
  const color = (key: ColorKey) => designColor(preferences, key);
  const lowContrast = (["paper", "bookPaper"] as const).some((key) => (["ink", "heading"] as const).some((text) => contrast(color(key), color(text)) < 4.5));

  return <>
    <fieldset className="theme-swatches">
      <legend className="field-label">서재 테마</legend>
      <div>{themes.map((theme) => <label className="theme-swatch" key={theme.id}>
        <input type="radio" name="diary-theme" value={theme.id} checked={matches?.id === theme.id} onChange={() => applyPalette(theme.colors)} />
        <span className="theme-colors" aria-hidden="true">{(["desk", "paper", "accent"] as const).map((key) => <i key={key} style={{ backgroundColor: theme.colors[key] ?? colorFields[key].initial }} />)}</span>
        <strong lang="en">{theme.name}</strong><small>{theme.description}</small>
      </label>)}</div>
    </fieldset>
    <p className="design-note">{matches ? "테마를 고르면 색상만 바뀌어요." : "직접 고른 색상으로 꾸미고 있어요."}</p>
    {themeColorKeys.map((key) => <ColorField key={key} field={key} />)}
    {lowContrast && <p className="design-note form-error" role="status">글씨와 배경색이 비슷해 읽기 어려울 수 있어요.</p>}
  </>;
}

function LayoutSettings() {
  const { preferences, change } = useDesign();
  return <>
    <SelectField name="화면 배치" options={layouts} value={preferences.layout ?? "auto"} update={(value) => change("layout", value)} />
    <p className="design-note">화면 너비에 맞춰 메뉴와 내용이 배치돼요. 좁은 화면에서는 내용이 한 열로 표시돼요.</p>
    <Sliders fields={designSections.layout.sliders} />
  </>;
}

function SelectField<T extends string>({ name, options, value, update }: { name: string; options: Record<T, string>; value: T; update: (value: T) => void }) {
  const id = useId();
  return <div className="design-field">
    <label htmlFor={id}>{name}</label>
    <select className="diary-field" id={id} value={value} onChange={(event) => update(event.target.value as T)}>
      {(Object.keys(options) as T[]).map((key) => <option key={key} value={key}>{options[key]}</option>)}
    </select>
  </div>;
}

function Sliders({ fields }: { fields: readonly SliderKey[] }) {
  return fields.map((field) => <Slider key={field} field={field} />);
}

function Slider({ field }: { field: SliderKey }) {
  const { preferences, change } = useDesign();
  const id = useId();
  const { label, min, max, step, initial, unit } = sliders[field];

  const value = preferences[field] ?? initial;

  // 드래그 중에는 임시 값만 변경
  const [draft, setDraft] = useState(value);

  // 외부에서 설정이 변경되면 임시 값도 동기화
  useEffect(() => {
    setDraft(value);
  }, [value]);

  const valueLabel = field === "left"
    ? `왼쪽 ${draft} · 오른쪽 ${100 - draft}`
    : `${draft}${unit}`;

  // 드래그가 끝났을 때 실제 설정에 반영
  const commit = (nextValue: number) => {
    change(field, nextValue);
  };

  return (
    <div className="design-field">
      <div className="design-field-head">
        <label htmlFor={id}>{label}</label>
        <span aria-hidden="true">{valueLabel}</span>
      </div>

      <input
        id={id}
        type="range"
        name={field}
        min={min}
        max={max}
        step={step}
        value={draft}
        aria-valuetext={valueLabel}
        onChange={(event) => {
          setDraft(event.currentTarget.valueAsNumber);
        }}
        onPointerUp={(event) => {
          commit(event.currentTarget.valueAsNumber);
        }}
        onKeyUp={(event) => {
          commit(event.currentTarget.valueAsNumber);
        }}
        onBlur={(event) => {
          commit(event.currentTarget.valueAsNumber);
        }}
      />
    </div>
  );
}

function ColorField({ field }: { field: ColorKey }) {
  const { preferences, change } = useDesign();
  const id = useId();
  const { label } = colorFields[field];
  const value = designColor(preferences, field);
  return <div className="design-field color-field">
    <label htmlFor={id}>{label}</label>
    <div><input id={id} name={field} type="color" value={value} onChange={(event) => change(field, event.currentTarget.value)} /><span aria-hidden="true">{value.toUpperCase()}</span></div>
  </div>;
}

function BookPreview() {
  const { journal } = useJournal();
  const recent = journal?.entries.at(-1);
  const map = recent && journal?.maps.find((item) => item.id === recent.map);
  return <section className="design-preview" aria-labelledby="design-preview">
    <header className="design-preview-top">
      <div><h2 id="design-preview" tabIndex={-1}>책 미리보기</h2><p>기록 보관함과 같은 책이에요. 여기서는 글을 바꿀 수 없어요.</p></div>
      <span className="desk-tag">{recent ? "최근 기록" : "예시 글"} · 읽기 전용</span>
    </header>
    <div className="record-reader"><BookSpread><BookPage record={recent ?? sample} mapName={map?.name} /></BookSpread></div>
    <a className="gold-link design-return" href="#design-controls-title">설정값으로 돌아가기</a>
  </section>;
}
