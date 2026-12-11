const hour = 3_600_000;
export const dayMilliseconds = 24 * hour;
const seoulOffset = 9 * hour;
export const releaseHour = 18;
const releaseOffset = releaseHour * hour - seoulOffset;
const keywords = ["여름", "겨울", "기억", "그리움", "편지", "우연", "바다", "골목", "만남", "이별", "영원", "낙엽", "새벽", "창문", "온기", "침묵", "여행", "계절", "사랑", "후회", "등불", "파도", "그림자", "숨결", "햇살", "모서리", "비밀", "달빛", "여백", "벚꽃", "먼지", "기다림", "문턱", "비", "모래", "노을", "길", "눈송이", "틈", "발자국", "종소리", "바람", "책갈피", "잠", "무지개", "바위", "풍경", "밤하늘"];
const dateFormat = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });
const characters = new Intl.Segmenter("ko", { granularity: "grapheme" });

export const minimum = 50;
export const nameLimit = 32;
export const noteLimit = 90;
export const writingDay = (now: number) => Math.floor((now - releaseOffset) / dayMilliseconds);
export const seoulDay = (now: number) => Math.floor((now + seoulOffset) / dayMilliseconds);
export const dayKey = (index: number) => new Date(index * dayMilliseconds).toISOString().slice(0, 10);
export const dayLabel = (index: number) => dateFormat.format(index * dayMilliseconds);
export const nextRelease = (index: number) => (index + 1) * dayMilliseconds + releaseOffset;
export function countCharacters(body: string) {
  let length = 0;
  for (const _ of characters.segment(body)) length++;
  return length;
}

export type JournalMap = { id: string; name: string; note: string };
export type Draft = { body: string; map: string };
export type Entry = Draft & { id: string; date: string; word: string; x: number; y: number; favorite?: boolean };
export type Journal = { seed: number; firstDay: number; maps: JournalMap[]; entries: Entry[]; favoriteOrder?: string[] };
export type JournalSnapshot = { journal: Journal; drafts: [string, Draft][] };

export const newestFirst = (a: Entry, b: Entry) => b.id.localeCompare(a.id);

export function orderedFavorites(journal: Journal) {
  const ranks = new Map(journal.favoriteOrder?.map((id, index) => [id, index]));
  return journal.entries.filter((entry) => entry.favorite).sort((a, b) =>
    (ranks.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (ranks.get(b.id) ?? Number.MAX_SAFE_INTEGER) || newestFirst(a, b));
}

export function newJournal(now: number): Journal {
  return {
    seed: crypto.getRandomValues(new Uint32Array(1))[0], firstDay: writingDay(now), entries: [],
    maps: [
      { id: "first", name: "첫 문장의 섬", note: "낯선 단어에서 첫 문장이 시작된 곳" },
      { id: "forest", name: "계절의 숲", note: "계절이 바뀔 때마다 다시 걷고 싶은 길" },
    ],
  };
}

function shuffled(seed: number, cycle: number) {
  let bits = ((seed ^ Math.imul(cycle + 1, 0x9e3779b9)) >>> 0) || 1;
  const result = keywords.slice();
  for (let i = result.length - 1; i > 0; i--) {
    bits ^= bits << 13; bits ^= bits >>> 17; bits ^= bits << 5;
    const j = (bits >>> 0) % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// A date has one immutable slot in the shuffled sequence, including days the diary was closed.
export function wordFor(journal: Journal, index: number) {
  const offset = index - journal.firstDay;
  if (offset < 0) return undefined;
  const cycle = Math.floor(offset / keywords.length);
  const words = shuffled(journal.seed, cycle);
  if (cycle > 0 && words[0] === shuffled(journal.seed, cycle - 1).at(-1)) {
    [words[0], words[1]] = [words[1], words[0]];
  }
  return words[offset % keywords.length];
}

export function placeMarker(entries: Entry[], map: string) {
  const existing = entries.filter((entry) => entry.map === map);
  const range = map === "forest" ? [13, 85, 28, 82] : map === "first" ? [19, 81, 30, 75] : [34, 66, 32, 66];
  let best = { x: 50, y: 50 };
  let bestGap = -1;
  for (let i = 0; i < 150; i++) {
    const x = range[0] + Math.random() * (range[1] - range[0]);
    const y = range[2] + Math.random() * (range[3] - range[2]);
    const gap = existing.reduce((nearest, item) => Math.min(nearest, Math.hypot(x - item.x, (y - item.y) * .74)), Infinity);
    if (gap >= 14) return { x, y };
    if (gap > bestGap) { best = { x, y }; bestGap = gap; }
  }
  return best;
}
