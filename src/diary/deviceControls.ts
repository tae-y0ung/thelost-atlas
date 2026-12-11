import { createContext, use } from "react";

export const DeviceControls = createContext<{ connected: boolean; begin: () => void } | null>(null);
export const useDeviceControls = () => use(DeviceControls);
