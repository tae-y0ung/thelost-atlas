import { BackupError, createBackup, invalidBackup, parseBackup, type Backup } from "./backupFormat";
import { designStorageKey, readDesign, serializeDesign } from "./designPreferences";
import { linkedWorkspace, workspaceChanged } from "./linkedWorkspace";
import { snapshotJournal } from "./storage";

const maxBytes = 50 * 1024 * 1024;
export type { Backup } from "./backupFormat";

export async function readBackup(file: File) {
  if (file.size > maxBytes) throw new BackupError("50MB 이하의 백업 파일을 골라 주세요.");
  let value: unknown;
  try { value = JSON.parse(await file.text()); } catch { throw invalidBackup(); }
  return parseBackup(value);
}

export async function currentLibrary() {
  if (linkedWorkspace.current) {
    const { journal, drafts, design } = linkedWorkspace.current;
    return { snapshot: structuredClone({ journal, drafts }), rawDesign: serializeDesign(design) };
  }
  return localLibrary();
}

export async function localLibrary() {
  const snapshot = await snapshotJournal();
  return { snapshot, rawDesign: localStorage.getItem(designStorageKey) };
}

export async function downloadBackup(original = false) {
  const { snapshot, rawDesign } = await (original ? localLibrary() : currentLibrary());
  const backup = createBackup(snapshot, readDesign(rawDesign));
  const data = new Blob([JSON.stringify(backup)], { type: "application/json" });
  if (data.size > maxBytes) throw new BackupError("기록이 50MB를 넘어 백업 파일을 만들지 못했어요. 기존 기록은 그대로예요.");
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `the-lost-atlas_${backup.exportedAt.slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function restoreBackup(backup: Backup, expected: Awaited<ReturnType<typeof currentLibrary>>) {
  function check(current: Awaited<ReturnType<typeof currentLibrary>>) {
    if (JSON.stringify(current.snapshot) !== JSON.stringify(expected.snapshot) || current.rawDesign !== expected.rawDesign) {
      throw new BackupError("파일을 고른 뒤 서재가 바뀌었어요. 백업 파일을 다시 골라 확인해 주세요.");
    }
  }
  const workspace = linkedWorkspace.current;
  if (workspace) {
    check({ snapshot: { journal: workspace.journal, drafts: workspace.drafts }, rawDesign: serializeDesign(workspace.design) });
    linkedWorkspace.current = structuredClone(backup);
    workspaceChanged();
    return { journal: backup.journal, drafts: backup.drafts };
  }
  const nextDesign = serializeDesign(backup.design);
  let changedDesign = false;
  try {
    return await snapshotJournal((current) => {
      check({ snapshot: current, rawDesign: localStorage.getItem(designStorageKey) });
      localStorage.setItem(designStorageKey, nextDesign);
      changedDesign = true;
      return { journal: backup.journal, drafts: backup.drafts };
    });
  } catch (error) {
    // The two browser stores cannot share a transaction. Undo the design write on abort.
    if (changedDesign && localStorage.getItem(designStorageKey) === nextDesign) {
      if (expected.rawDesign === null) localStorage.removeItem(designStorageKey);
      else localStorage.setItem(designStorageKey, expected.rawDesign);
    }
    throw error;
  }
}
