import React from 'react';

export type ToastKind = 'info' | 'success' | 'error' | 'loading';
export type Toast = { id: string; message: string; kind: ToastKind; createdAt: number };

// Custom event names
const SHOW = 'youontrack:toast:show';
const UPDATE = 'youontrack:toast:update';
const DISMISS = 'youontrack:toast:dismiss';

export default function Toaster() {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const timers = React.useRef<Record<string, number>>({});

  const schedule = React.useCallback((id: string, duration: number | undefined) => {
    if (!duration || duration <= 0) return;
    if (timers.current[id]) window.clearTimeout(timers.current[id]);
    timers.current[id] = window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
      delete timers.current[id];
    }, duration);
  }, []);

  React.useEffect(() => {
    function onShow(e: Event) {
      const { id, message, kind, duration } = (e as CustomEvent).detail || {};
      const toast: Toast = { id, message, kind: kind || 'info', createdAt: Date.now() };
      setToasts((prev) => [...prev.filter((t) => t.id !== id), toast]);
      schedule(id, duration ?? (kind === 'loading' ? 0 : 3000));
    }
    function onUpdate(e: Event) {
      const { id, patch } = (e as CustomEvent).detail || {};
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      if (patch?.duration !== undefined) schedule(id, patch.duration);
    }
    function onDismiss(e: Event) {
      const { id } = (e as CustomEvent).detail || {};
      setToasts((prev) => prev.filter((t) => t.id !== id));
      if (timers.current[id]) { window.clearTimeout(timers.current[id]); delete timers.current[id]; }
    }
    window.addEventListener(SHOW, onShow as any);
    window.addEventListener(UPDATE, onUpdate as any);
    window.addEventListener(DISMISS, onDismiss as any);
    return () => {
      window.removeEventListener(SHOW, onShow as any);
      window.removeEventListener(UPDATE, onUpdate as any);
      window.removeEventListener(DISMISS, onDismiss as any);
      Object.values(timers.current).forEach((t) => window.clearTimeout(t));
    };
  }, [schedule]);

  return (
    <div className="fixed top-3 right-3 z-[100] flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id}
             className={`min-w-[220px] max-w-sm rounded-md border px-3 py-2 shadow-sm backdrop-blur-sm
                         bg-white/90 text-slate-900 dark:bg-slate-900/90 dark:text-slate-100
                         ${t.kind==='success' ? 'border-green-400' : t.kind==='error' ? 'border-red-400' : t.kind==='loading' ? 'border-indigo-400' : 'border-slate-300 dark:border-slate-700'}`}
        >
          <div className="flex items-start gap-2">
            <span aria-hidden className={`mt-0.5 h-4 w-4 flex-shrink-0 rounded-full
                ${t.kind==='success' ? 'bg-green-500' : t.kind==='error' ? 'bg-red-500' : t.kind==='loading' ? 'bg-indigo-500 animate-pulse' : 'bg-slate-400'}`}></span>
            <div className="text-sm leading-5">{t.message}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
