import type { CSSProperties } from "react";

export const sliders = {
  writeSize: { label: "글쓰기 본문", min: 16, max: 44, step: 1, initial: 28, unit: "px" },
  readSize: { label: "기록 본문", min: 14, max: 40, step: 1, initial: 22, unit: "px" },
  title: { label: "제목 크기", min: 80, max: 130, step: 1, initial: 100, unit: "%" },
  meta: { label: "날짜·보조 글씨", min: 85, max: 140, step: 1, initial: 100, unit: "%" },
  leading: { label: "줄 간격", min: 1.2, max: 2.3, step: .01, initial: 1.55, unit: "배" },
  tracking: { label: "글자 간격", min: -1, max: 4, step: .1, initial: 0, unit: "px" },
  bookWidth: { label: "책 너비 상한", min: 480, max: 1440, step: 10, initial: 1000, unit: "px" },
  bookHeight: { label: "책 최소 높이", min: 240, max: 820, step: 10, initial: 370, unit: "px" },
  left: { label: "좌우 페이지 비율", min: 25, max: 65, step: 1, initial: 50, unit: "%" },
  inset: { label: "책 안쪽 여백", min: 8, max: 60, step: 1, initial: 36, unit: "px" },
  radius: { label: "책 모서리", min: 0, max: 30, step: 1, initial: 6, unit: "px" },
  shadow: { label: "그림자 크기", min: 0, max: 64, step: 1, initial: 26, unit: "px" },
  density: { label: "그림자 농도", min: 0, max: 90, step: 1, initial: 47, unit: "%" },
  content: { label: "전체 콘텐츠 너비 상한", min: 640, max: 1760, step: 10, initial: 1350, unit: "px" },
  gutter: { label: "화면 여백 배율", min: 55, max: 150, step: 1, initial: 100, unit: "%" },
  buttonSize: { label: "메뉴·버튼 크기", min: 90, max: 135, step: 1, initial: 100, unit: "%" },
  spacing: { label: "요소 간격", min: 60, max: 155, step: 1, initial: 100, unit: "%" },
} as const;

export const colorFields = {
  desk: { label: "전체 배경", initial: "#3a261b" },
  paper: { label: "양피지", initial: "#f0dbae" },
  ink: { label: "본문 글씨", initial: "#392519" },
  heading: { label: "제목 글씨", initial: "#572f22" },
  border: { label: "테두리", initial: "#ae8054" },
  accent: { label: "버튼·강조", initial: "#84422e" },
  bookPaper: { label: "책 페이지", initial: "#f1dfb5" },
} as const;

export const fonts = {
  original: "서재 기본",
  pen: "나눔손글씨 펜",
  batang: "고운바탕",
  system: "기기 기본 고딕",
} as const;
export const layouts = { auto: "화면에 맞춰 자동 배치", stacked: "한 열로 보기", spread: "넓은 화면에서 나란히 보기" } as const;

export type SliderKey = keyof typeof sliders;
export type ColorKey = keyof typeof colorFields;
export type Palette = Partial<Record<ColorKey, string>>;
export type Preferences = Partial<Record<SliderKey, number>> & Palette & { font?: keyof typeof fonts; layout?: keyof typeof layouts; themeBookPaper?: string };

export const themes: { id: string; name: string; description: string; colors: Palette }[] = [
  { id: "classic", name: "Classic Parchment", description: "따뜻한 기본 서재", colors: {} },
  { id: "antique", name: "Antique Brown", description: "깊은 갈색과 오래된 종이", colors: { desk: "#302019", paper: "#dec092", ink: "#302016", heading: "#542e1e", border: "#946746", accent: "#693627", bookPaper: "#e9cb9d" } },
  { id: "ivory", name: "Ivory Paper", description: "차분한 아이보리", colors: { desk: "#423b30", paper: "#f6edd5", ink: "#322d26", heading: "#473d2b", border: "#aa9571", accent: "#63533a", bookPaper: "#faf0d9" } },
  { id: "rose", name: "Vintage Rose", description: "은은한 장밋빛 서재", colors: { desk: "#482c30", paper: "#f2d8ce", ink: "#3e252a", heading: "#63313d", border: "#ae786f", accent: "#84475a", bookPaper: "#f5dfd7" } },
];

const colorKeys = Object.keys(colorFields) as ColorKey[];
export const themeColorKeys = colorKeys.filter((key) => key !== "bookPaper");
export const designSections = {
  type: { label: "글꼴과 글씨", sliders: ["writeSize", "readSize", "title", "meta", "leading", "tracking"], extra: ["font"] },
  book: { label: "책 모양", sliders: ["bookWidth", "bookHeight", "left", "inset", "radius", "shadow", "density"], extra: ["bookPaper"] },
  color: { label: "색상과 테마", sliders: [], extra: [...themeColorKeys, "themeBookPaper"] },
  layout: { label: "화면 배치", sliders: ["content", "gutter", "buttonSize", "spacing"], extra: ["layout"] },
} as const satisfies Record<string, { label: string; sliders: readonly SliderKey[]; extra: readonly (keyof Preferences)[] }>;
export type DesignSection = keyof typeof designSections;
export const designSectionIds = Object.keys(designSections) as DesignSection[];
export const sectionKeys = (section: DesignSection) => [...designSections[section].sliders, ...designSections[section].extra];
const sliderKeys = Object.keys(sliders) as SliderKey[];
export const designStorageKey = "the-lost-atlas:design:v1";
export const designScopeVersion = 1;
export const serializeDesign = (preferences: Preferences) => JSON.stringify({ ...preferences, scopeVersion: designScopeVersion });

export function readDesign(raw: string | null): Preferences {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return {};
    const source = value as Record<string, unknown>;
    const next: Preferences = {};
    for (const key of sliderKeys) {
      const number = source[key];
      const { min, max } = sliders[key];
      if (typeof number === "number" && Number.isFinite(number)) next[key] = Math.max(min, Math.min(max, number));
    }
    for (const key of [...colorKeys, "themeBookPaper"] as const) {
      const color = source[key];
      if (typeof color === "string" && /^#[\da-f]{6}$/i.test(color)) next[key] = color.toLowerCase();
    }
    if (typeof source.font === "string" && Object.hasOwn(fonts, source.font)) next.font = source.font as Preferences["font"];
    if (typeof source.layout === "string" && Object.hasOwn(layouts, source.layout)) next.layout = source.layout as Preferences["layout"];
    // Older presets stored the theme page color in the same field as a manual page color.
    if (source.scopeVersion !== designScopeVersion && next.bookPaper && !next.themeBookPaper &&
      themes.some(({ colors }) => colors.bookPaper === next.bookPaper && samePalette(next, colors))) {
      next.themeBookPaper = next.bookPaper;
      delete next.bookPaper;
    }
    return next;
  } catch { return {}; }
}

export function samePalette(a: Palette, b: Palette) {
  return themeColorKeys.every((key) => designColor(a, key) === designColor(b, key));
}

export function designColor(prefs: Palette & { themeBookPaper?: string }, key: ColorKey) {
  return prefs[key] ?? (key === "bookPaper" ? prefs.themeBookPaper : undefined) ?? colorFields[key].initial;
}

function luminance(hex: string) {
  const linear = [1, 3, 5].map((index) => {
    const s = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
  });
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
}

export function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

export function designStyle(prefs: Preferences): CSSProperties {
  const style: Record<string, string | number> = {};
  const lengths = {
    writeSize: "--write-size", readSize: "--read-size", bookWidth: "--book-width", bookHeight: "--book-height",
    inset: "--book-inset", radius: "--book-radius", shadow: "--book-shadow", tracking: "--body-tracking", content: "--content-width",
  } as const;
  const scales = {
    title: "--title-scale", meta: "--meta-scale", density: "--book-shadow-alpha", gutter: "--gutter-scale",
    buttonSize: "--control-scale", spacing: "--spacing-scale",
  } as const;
  for (const key of Object.keys(lengths) as (keyof typeof lengths)[]) if (prefs[key] !== undefined) style[lengths[key]] = `${prefs[key]}px`;
  for (const key of Object.keys(scales) as (keyof typeof scales)[]) if (prefs[key] !== undefined) style[scales[key]] = prefs[key] / 100;
  if (prefs.left !== undefined) style["--book-left"] = `${prefs.left}%`;
  if (prefs.leading !== undefined) style["--body-leading"] = style["--write-leading"] = prefs.leading;
  const colors = { desk: "--desk", paper: "--parchment-color", ink: "--paper-ink", heading: "--paper-heading", border: "--design-border", accent: "--design-accent", bookPaper: "--book-paper" } as const;
  for (const key of colorKeys) if (prefs[key]) style[colors[key]] = prefs[key];
  if (!prefs.bookPaper && prefs.themeBookPaper) style["--book-paper"] = prefs.themeBookPaper;
  if (prefs.heading) style["--desk-heading"] = "color-mix(in srgb, #fff4dd 78%, var(--paper-heading))";
  if (prefs.accent) style["--accent-ink"] = contrast(prefs.accent, "#ffffff") > contrast(prefs.accent, "#000000") ? "#ffffff" : "#000000";
  return style as CSSProperties;
}
