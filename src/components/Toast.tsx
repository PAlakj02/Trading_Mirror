import { useEffect, useState } from 'react';

export interface ToastItem {
  id: string;
  tone: 'good' | 'bad' | 'neutral';
  message: string;
  /** Crash/halt/hype-class events -- shown a little longer than routine news. */
  important?: boolean;
}

const TONE_STYLE: Record<ToastItem['tone'], string> = {
  good: 'border-good bg-good-dim text-good',
  bad: 'border-bad bg-bad-dim text-bad',
  neutral: 'border-border bg-surface text-ink',
};

const TONE_ICON: Record<ToastItem['tone'], string> = { good: '📈', bad: '📉', neutral: '📰' };

const NORMAL_DWELL_MS = 6000;
const IMPORTANT_DWELL_MS = 9000;
const EXIT_MS = 320;
const MAX_VISIBLE = 4;

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const dwell = toast.important ? IMPORTANT_DWELL_MS : NORMAL_DWELL_MS;
    const t = setTimeout(() => setLeaving(true), dwell);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => onDismiss(toast.id), EXIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 text-xs whitespace-pre-line leading-snug shadow-sm ${TONE_STYLE[toast.tone]} ${
        toast.important ? 'font-bold' : 'font-medium'
      } ${leaving ? 'anim-toast-out' : 'anim-toast-in'}`}
    >
      <span className="mr-1.5">{toast.important ? '❗' : TONE_ICON[toast.tone]}</span>
      {toast.message}
    </div>
  );
}

export function ToastStack({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  const visible = toasts.slice(-MAX_VISIBLE);
  if (visible.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 z-40 flex flex-col gap-2 max-w-xs w-full">
      {visible.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
