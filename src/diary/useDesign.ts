import { createContext, use } from "react";
import type { DesignSection, Palette, Preferences } from "./designPreferences";

export const DesignContext = createContext<{
  preferences: Preferences;
  storageError: boolean;
  change: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  applyPalette: (palette: Palette) => void;
  reset: (section: DesignSection) => void;
  reload: () => void;
} | null>(null);

export function useDesign() {
  const context = use(DesignContext);
  if (!context) throw new Error("Design preferences are not ready");
  return context;
}
