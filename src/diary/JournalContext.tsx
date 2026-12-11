import { useCallback, useEffect, useState, type ReactNode } from "react";
import { nextRelease, writingDay, type Journal } from "./journal";
import { loadJournal } from "./storage";
import { JournalContext } from "./useJournal";
import { workspaceReloaded } from "./linkedWorkspace";
export { useJournal } from "./useJournal";

const readReleaseDay = () => writingDay(Date.now());

export function JournalProvider({ children }: { children: ReactNode }) {
  const [journal, setJournal] = useState<Journal | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [releaseDay, setReleaseDay] = useState(readReleaseDay);
  const accept = useCallback((next: Journal) => { setJournal(next); setUnavailable(false); }, []);

  useEffect(() => {
    let disposed = false;
    let timer: number;
    const reload = () => {
      void loadJournal().then((value) => { if (!disposed) accept(value); }, () => { if (!disposed) setUnavailable(true); });
    };
    const updateDays = () => {
      window.clearTimeout(timer);
      const next = readReleaseDay();
      setReleaseDay(next);
      timer = window.setTimeout(updateDays, Math.max(1, Math.min(15_000, nextRelease(next) - Date.now())));
    };
    const onFocus = () => { updateDays(); reload(); };
    const onVisibility = () => { if (document.visibilityState === "visible") onFocus(); };
    reload();
    updateDays();
    window.addEventListener("focus", onFocus);
    window.addEventListener(workspaceReloaded, reload);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { disposed = true; window.clearTimeout(timer); window.removeEventListener("focus", onFocus); window.removeEventListener(workspaceReloaded, reload); document.removeEventListener("visibilitychange", onVisibility); };
  }, [accept]);

  return <JournalContext value={{ journal, unavailable, releaseDay, accept }}>{children}</JournalContext>;
}
