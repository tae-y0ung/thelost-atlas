import type { Backup } from "./backupFormat";

export const linkedWorkspace: { current: Backup | null; onChange: (() => void) | null } = { current: null, onChange: null };
export const workspaceReloaded = "atlas-workspace-reloaded";
export function workspaceChanged() { linkedWorkspace.onChange?.(); }
export function replaceWorkspace(library: Backup) {
  linkedWorkspace.current = library;
  window.dispatchEvent(new Event(workspaceReloaded));
}
