import { countCharacters, dayKey, dayMilliseconds, type Entry } from "./journal";

const monthFormat = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long" });
export const countFormat = new Intl.NumberFormat("ko-KR");
export const firstMonth = 1900 * 12;
export const lastMonth = 9999 * 12 + 11;

export function monthFromKey(key: string | null) {
  if (!key || !/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) return null;
  const serial = Number(key.slice(0, 4)) * 12 + Number(key.slice(5)) - 1;
  return serial >= firstMonth && serial <= lastMonth ? serial : null;
}

export function monthInfo(serial: number) {
  const year = Math.floor(serial / 12);
  const month = serial % 12;
  const start = Date.UTC(year, month, 1);
  return {
    year, month, start,
    startDay: Math.floor(start / dayMilliseconds),
    key: `${year}-${String(month + 1).padStart(2, "0")}`,
    label: monthFormat.format(start),
    weekday: new Date(start).getUTCDay(),
    days: (Date.UTC(year, month + 1, 1) - start) / dayMilliseconds,
  };
}

export function currentStreak(entries: readonly Entry[], today: number) {
  const days = new Set(entries.map((entry) => entry.id));
  let cursor = days.has(dayKey(today)) ? today : today - 1;
  let streak = 0;
  while (days.has(dayKey(cursor))) { streak++; cursor--; }
  return streak;
}

export function yearCounts(entries: readonly Entry[], year: number) {
  const rows = Array.from({ length: 12 }, () => ({ entries: 0, characters: 0 }));
  for (const entry of entries) {
    if (entry.id.slice(0, 4) !== String(year)) continue;
    const row = rows[Number(entry.id.slice(5, 7)) - 1];
    if (!row) continue;
    row.entries++;
    row.characters += countCharacters(entry.body);
  }
  return rows;
}
