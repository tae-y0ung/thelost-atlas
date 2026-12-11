import { useEffect, useId, useRef, type ReactNode } from "react";

export function DiaryDialog({ children, title, busy = false, close }: { children: ReactNode; title: string; busy?: boolean; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog className="record-dialog" ref={ref} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); if (!busy) close(); }}>
    <h2 id={titleId}>{title}</h2>{children}
  </dialog>;
}
