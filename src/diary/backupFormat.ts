import { designScopeVersion, readDesign, type Preferences } from "./designPreferences";
import { nameLimit, noteLimit, type Draft, type Entry, type JournalMap, type JournalSnapshot } from "./journal";

const format = "the-lost-atlas";
export type Backup = JournalSnapshot & { format: typeof format; version: 1; exportedAt: string; design: Preferences };
export const createBackup = (snapshot: JournalSnapshot, design: Preferences): Backup =>
  ({ format, version: 1, exportedAt: new Date().toISOString(), ...snapshot, design });
export class BackupError extends Error {}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}
function within(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}
export const invalidBackup = () => new BackupError("백업 파일의 형식이나 내용이 올바르지 않아요. 이 서재에서 내려받은 원본 파일을 골라 주세요.");
const invalid = invalidBackup;

export function parseBackup(value: unknown): Backup {
  if (!record(value) || value.format !== format) throw invalid();
  if (value.version !== 1) throw new BackupError("이 버전의 백업은 열 수 없어요. 원래 백업을 만든 서재에서 확인해 주세요.");
  const { journal, drafts, design, exportedAt } = value;
  if (!record(journal) || !Array.isArray(journal.maps) || !journal.maps.length || !Array.isArray(journal.entries) || !Array.isArray(drafts) ||
      !record(design) || typeof exportedAt !== "string" || !Number.isFinite(Date.parse(exportedAt)) ||
      !within(journal.seed, 0, 0xffffffff) || !Number.isInteger(journal.seed) || !within(journal.firstDay, -719528, 2932896) || !Number.isInteger(journal.firstDay)) throw invalid();
  const mapIds = new Set<string>();
  const maps = journal.maps.map((map: unknown): JournalMap => {
    if (!record(map) || typeof map.id !== "string" || !/^(first|forest|[a-f0-9]{32})$/.test(map.id) || mapIds.has(map.id) ||
      typeof map.name !== "string" || !map.name.trim() || map.name.length > nameLimit || typeof map.note !== "string" || map.note.length > noteLimit) throw invalid();
    mapIds.add(map.id);
    return { id: map.id, name: map.name, note: map.note };
  });
  const entryIds = new Set<string>();
  const entries = journal.entries.map((entry: unknown): Entry => {
    if (!record(entry) || !validDate(entry.id) || !validDate(entry.date) || entryIds.has(entry.id) ||
      typeof entry.word !== "string" || !entry.word.trim() || typeof entry.body !== "string" || !entry.body ||
      typeof entry.map !== "string" || !mapIds.has(entry.map) || !within(entry.x, 0, 100) || !within(entry.y, 0, 100) ||
      (entry.favorite !== undefined && typeof entry.favorite !== "boolean")) throw invalid();
    entryIds.add(entry.id);
    const { id, date, word, body, map, x, y, favorite } = entry;
    return { id, date, word, body, map, x, y, ...(favorite === undefined ? {} : { favorite }) };
  });
  const draftIds = new Set<string>();
  const checkedDrafts = drafts.map((item: unknown): [string, Draft] => {
    if (!Array.isArray(item) || item.length !== 2) throw invalid();
    const [id, draft] = item;
    if (!validDate(id) || draftIds.has(id) || entryIds.has(id) || !record(draft) || typeof draft.body !== "string" ||
      typeof draft.map !== "string" || (draft.map !== "" && !mapIds.has(draft.map))) throw invalid();
    draftIds.add(id);
    return [id, { body: draft.body, map: draft.map }];
  });
  const preferences = readDesign(JSON.stringify({ ...design, scopeVersion: designScopeVersion }));
  if (Object.entries(design).some(([key, item]) => !Object.hasOwn(preferences, key) || preferences[key as keyof Preferences] !== item)) throw invalid();
  const { favoriteOrder } = journal;
  if (favoriteOrder !== undefined) {
    const favoriteIds = new Set(entries.filter((entry) => entry.favorite).map((entry) => entry.id));
    if (!Array.isArray(favoriteOrder) || new Set(favoriteOrder).size !== favoriteOrder.length || !favoriteOrder.every((id) => favoriteIds.has(id))) throw invalid();
  }
  return { format, version: 1, exportedAt, journal: { seed: journal.seed, firstDay: journal.firstDay, maps, entries, ...(favoriteOrder === undefined ? {} : { favoriteOrder }) }, drafts: checkedDrafts, design: preferences };
}
