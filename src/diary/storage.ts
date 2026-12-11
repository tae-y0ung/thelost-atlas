import { countCharacters, dayKey, minimum, nameLimit, newJournal, noteLimit, orderedFavorites, placeMarker, seoulDay, wordFor, writingDay, type Draft, type Entry, type Journal, type JournalSnapshot } from "./journal";
import { linkedWorkspace, workspaceChanged } from "./linkedWorkspace";

const journalKey = "journal";
let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  return database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("the-lost-atlas", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("journal");
      request.result.createObjectStore("drafts");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(request.error); };
  });
}

export class JournalError extends Error {}

async function writeJournal(change: (journal: Journal, drafts: { delete: (id: string) => unknown }) => void, remap?: (draft: Draft) => Draft) {
  const active = linkedWorkspace.current;
  if (active) {
    const journal = structuredClone(active.journal);
    let drafts = active.drafts;
    change(journal, { delete: (id) => { drafts = drafts.filter(([key]) => key !== id); } });
    if (remap) drafts = drafts.map(([id, draft]) => [id, remap(draft)]);
    linkedWorkspace.current = { ...active, journal, drafts };
    workspaceChanged();
    return journal;
  }
  const db = await openDatabase();
  return new Promise<Journal>((resolve, reject) => {
    const transaction = db.transaction(["journal", "drafts"], "readwrite");
    const store = transaction.objectStore("journal");
    const request = store.get(journalKey);
    let result: Journal;
    let failure: unknown;
    request.onsuccess = () => {
      try {
        result = (request.result as Journal | undefined) ?? newJournal(Date.now());
        const drafts = transaction.objectStore("drafts");
        change(result, drafts);
        if (remap) {
          const cursor = drafts.openCursor();
          cursor.onsuccess = () => {
            const row = cursor.result;
            if (!row) return;
            const draft = row.value as Draft;
            const next = remap(draft);
            if (next !== draft) row.update(next);
            row.continue();
          };
        }
        store.put(result, journalKey);
      } catch (error) {
        failure = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(failure ?? transaction.error);
  });
}

export const loadJournal = () => linkedWorkspace.current ? Promise.resolve(linkedWorkspace.current.journal) : writeJournal(() => {});

export async function snapshotJournal(replace?: (current: JournalSnapshot) => JournalSnapshot) {
  if (!replace) await loadJournal();
  const db = await openDatabase();
  return new Promise<JournalSnapshot>((resolve, reject) => {
    const transaction = db.transaction(["journal", "drafts"], replace ? "readwrite" : "readonly");
    const journal = transaction.objectStore("journal");
    const drafts = transaction.objectStore("drafts");
    const request = journal.get(journalKey);
    const cursor = drafts.openCursor();
    const rows: JournalSnapshot["drafts"] = [];
    let result: JournalSnapshot;
    let failure: unknown;
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (row) { rows.push([row.key as string, row.value as Draft]); row.continue(); return; }
      try {
        if (!request.result) throw new Error("Missing journal");
        const current = { journal: request.result as Journal, drafts: rows };
        result = replace ? replace(current) : current;
        if (replace) {
          journal.put(result.journal, journalKey);
          drafts.clear();
          for (const [id, draft] of result.drafts) drafts.put(draft, id);
        }
      } catch (error) { failure = error; transaction.abort(); }
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(failure ?? transaction.error);
  });
}

export async function loadDraft(id: string) {
  if (linkedWorkspace.current) return linkedWorkspace.current.drafts.find(([key]) => key === id)?.[1];
  const db = await openDatabase();
  return new Promise<Draft | undefined>((resolve, reject) => {
    const request = db.transaction("drafts").objectStore("drafts").get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function storeDraft(id: string, draft: Draft) {
  const active = linkedWorkspace.current;
  if (active) {
    if (active.journal.entries.some((entry) => entry.id === id)) throw new JournalError("다른 기기에서 이 글을 이미 저장했어요.");
    const drafts = [...active.drafts.filter(([key]) => key !== id), [id, validDraftMap(draft, active.journal)] as [string, Draft]].sort(([a], [b]) => a.localeCompare(b));
    linkedWorkspace.current = { ...active, drafts };
    workspaceChanged();
    return;
  }
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(["drafts", "journal"], "readwrite");
    const request = transaction.objectStore("journal").get(journalKey);
    request.onsuccess = () => {
      const journal = request.result as Journal | undefined;
      if (journal?.entries.some((entry) => entry.id === id)) return;
      transaction.objectStore("drafts").put(journal ? validDraftMap(draft, journal) : draft, id);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

function validDraftMap(draft: Draft, journal: Journal): Draft {
  return draft.map && !journal.maps.some((map) => map.id === draft.map) ? { ...draft, map: "" } : draft;
}

export type ProtectedCache = { iv: Uint8Array<ArrayBuffer>; cipher: ArrayBuffer };
export async function readProtectedCache(id: string) {
  const db = await openDatabase();
  return new Promise<ProtectedCache | undefined>((resolve, reject) => {
    const request = db.transaction("journal").objectStore("journal").get(`linked:${id}`);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function writeProtectedCache(id: string, value: ProtectedCache) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction("journal", "readwrite");
    transaction.objectStore("journal").put(value, `linked:${id}`);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

export function renameMap(id: string, name: string, note: string) {
  return writeJournal((journal) => {
    const map = journal.maps.find((item) => item.id === id);
    if (!map) throw new JournalError("바꿀 지도를 찾지 못했어요.");
    if (!name.trim()) throw new JournalError("지도 이름을 입력해 주세요.");
    map.name = name.trim().slice(0, nameLimit);
    map.note = note.trim().slice(0, noteLimit);
  });
}

export function addMap(id: string, name: string, note: string) {
  return writeJournal((journal) => {
    if (!name.trim()) throw new JournalError("지도 이름을 입력해 주세요.");
    if (journal.maps.some((map) => map.id === id)) throw new JournalError("이미 만든 지도예요. 지도 보관함에서 확인해 주세요.");
    journal.maps.push({ id, name: name.trim().slice(0, nameLimit), note: note.trim().slice(0, noteLimit) });
  });
}

export function deleteMap(id: string, destination: string, expectedCount: number) {
  return writeJournal((journal) => {
    if (!journal.maps.some((map) => map.id === id)) throw new JournalError("삭제할 지도를 찾지 못했어요.");
    if (journal.maps.length < 2) throw new JournalError("지도는 한 개 이상 남겨야 해요.");
    const moved = journal.entries.filter((entry) => entry.map === id);
    if (moved.length !== expectedCount) throw new JournalError("이 지도에 있는 글이 바뀌었어요. 창을 닫고 편수를 다시 확인해 주세요.");
    if ((destination || moved.length) && !journal.maps.some((map) => map.id === destination && map.id !== id)) {
      throw new JournalError("글을 옮길 다른 지도를 골라 주세요.");
    }
    for (const entry of moved) Object.assign(entry, placeMarker(journal.entries, destination), { map: destination });
    journal.maps = journal.maps.filter((map) => map.id !== id);
  }, (draft) => draft.map === id ? { ...draft, map: destination } : draft);
}

export function addEntry(index: number, draft: Draft) {
  return writeJournal((journal, drafts) => {
    const now = Date.now();
    const id = dayKey(index);
    const word = wordFor(journal, index);
    if (!word || index !== writingDay(now)) throw new JournalError("글쓰기 날짜가 바뀌었어요. 오늘의 단어를 다시 확인해 주세요.");
    if (journal.entries.some((entry) => entry.id === id)) throw new JournalError("이 단어로 쓴 글이 이미 있어요. 기록 보관함에서 확인해 주세요.");
    if (!journal.maps.some((map) => map.id === draft.map)) throw new JournalError("글을 남길 지도를 골라 주세요.");
    if (countCharacters(draft.body) < minimum) throw new JournalError("공백을 포함해 50자 이상 써 주세요.");
    const entry: Entry = { id, date: dayKey(seoulDay(now)), word, ...draft, ...placeMarker(journal.entries, draft.map) };
    journal.entries.push(entry);
    drafts.delete(id);
  });
}

function requireEntry(journal: Journal, id: string) {
  const entry = journal.entries.find((item) => item.id === id);
  if (!entry) throw new JournalError("글을 찾지 못했어요. 목록에서 다시 확인해 주세요.");
  return entry;
}

export function editEntry(id: string, previousBody: string, body: string) {
  return writeJournal((journal) => {
    const entry = requireEntry(journal, id);
    if (entry.body !== previousBody) throw new JournalError("다른 탭에서 글이 바뀌었어요. 글을 다시 열어 확인해 주세요.");
    if (countCharacters(body) < minimum) throw new JournalError("공백을 포함해 50자 이상 써 주세요.");
    entry.body = body;
  });
}

export function setEntryFavorite(id: string, favorite: boolean) {
  return writeJournal((journal) => {
    requireEntry(journal, id).favorite = favorite;
    if (journal.favoriteOrder) journal.favoriteOrder = orderedFavorites(journal).map((entry) => entry.id);
  });
}

export function moveFavorite(id: string, direction: -1 | 1) {
  return writeJournal((journal) => {
    const order = orderedFavorites(journal).map((entry) => entry.id);
    const from = order.indexOf(id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= order.length) throw new JournalError("즐겨찾기 목록이 바뀌었어요. 순서를 다시 확인해 주세요.");
    [order[from], order[to]] = [order[to], order[from]];
    journal.favoriteOrder = order;
  });
}

export function deleteEntry(id: string) {
  return writeJournal((journal, drafts) => {
    requireEntry(journal, id);
    journal.entries = journal.entries.filter((entry) => entry.id !== id);
    if (journal.favoriteOrder) journal.favoriteOrder = journal.favoriteOrder.filter((item) => item !== id);
    drafts.delete(id);
  });
}
