import { createContext, use } from "react";
import type { Journal } from "./journal";

export const JournalContext = createContext<{
  journal: Journal | null; unavailable: boolean; releaseDay: number;
  accept: (next: Journal) => void;
} | null>(null);

export function useJournal() {
  const context = use(JournalContext);
  if (!context) throw new Error("Journal context is not ready");
  return context;
}
