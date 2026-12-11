import { useEffect, useRef, useState, type ReactNode } from "react";
import { designStorageKey, readDesign, sectionKeys, serializeDesign, themeColorKeys, type Preferences } from "./designPreferences";
import { DesignContext } from "./useDesign";
import { linkedWorkspace, workspaceChanged, workspaceReloaded } from "./linkedWorkspace";

function initialDesign() {
  if (linkedWorkspace.current) return { preferences: linkedWorkspace.current.design, storageError: false };
  try { return { preferences: readDesign(localStorage.getItem(designStorageKey)), storageError: false }; }
  catch { return { preferences: {}, storageError: true }; }
}

export function DesignProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialDesign);
  const current = useRef(state.preferences);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (linkedWorkspace.current) return;
      if (event.storageArea !== localStorage || (event.key !== designStorageKey && event.key !== null)) return;
      current.current = readDesign(event.newValue);
      setState({ preferences: current.current, storageError: false });
    }
    window.addEventListener("storage", sync);
    function reload() { const next = initialDesign(); current.current = next.preferences; setState(next); }
    window.addEventListener(workspaceReloaded, reload);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener(workspaceReloaded, reload); };
  }, []);

  function save(preferences: Preferences) {
    current.current = preferences;
    if (linkedWorkspace.current) {
      linkedWorkspace.current = { ...linkedWorkspace.current, design: preferences };
      setState({ preferences, storageError: false });
      workspaceChanged();
      return;
    }
    let storageError = false;
    try {
      if (Object.keys(preferences).length) localStorage.setItem(designStorageKey, serializeDesign(preferences));
      else localStorage.removeItem(designStorageKey);
    } catch { storageError = true; }
    setState({ preferences, storageError });
  }

  return <DesignContext value={{ ...state, reload: () => {
    const next = initialDesign();
    current.current = next.preferences;
    setState(next);
  }, change: (key, value) => save({ ...current.current, [key]: value }), applyPalette: (palette) => {
    const next = { ...current.current };
    for (const key of themeColorKeys) delete next[key];
    delete next.themeBookPaper;
    const { bookPaper, ...colors } = palette;
    save(bookPaper ? { ...next, ...colors, themeBookPaper: bookPaper } : { ...next, ...colors });
  }, reset: (section) => {
    const next = { ...current.current };
    for (const key of sectionKeys(section)) delete next[key];
    save(next);
  } }}>{children}</DesignContext>;
}
