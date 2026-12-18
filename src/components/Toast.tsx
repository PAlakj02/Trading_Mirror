import { useEffect, useState } from 'react';

export interface ToastItem {
  id: string;
  tone: 'good' | 'bad' | 'neutral';
  message: string;
  /** Crash/halt/hype-class events, shown a little longer than routine news. */
  important?: boolean;
  /** Short label communicating what kind of news this is (Market-Moving, Hype, Rumor, ...). */
  category?: string;
}

const TONE_STYLE: Record<ToastItem['tone'], string> = {
  good: 'bg-[var(--cy-lime)] text-[var(--cy-ink)]',
  bad: 'bg-[var(--cy-pink)] text-[var(--cy-ink)]',
  neutral: 'bg-white text-[var(--cy-ink)]',
};

const TONE_ICON: Record<ToastItem['tone'], string> = { good: '📈', bad: '📉', neutral: '📰' };

const NORMAL_DWELL_MS = 6000;
const IMPORTANT_DWELL_MS = 9000;
const EXIT_MS = 320;
const MAX_VISIBLE = 3;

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
      className={`relative border-2 border-[var(--cy-ink)] shadow-[3px_3px_0_var(--cy-ink)] pl-3 pr-7 py-2 text-xs whitespace-pre-line leading-snug ${TONE_STYLE[toast.tone]} ${
        toast.important ? 'font-bold border-l-[6px]' : 'font-medium'
      } ${leaving ? 'anim-toast-out' : 'anim-toast-in'}`}
    >
      <button
        type="button"
        onClick={() => setLeaving(true)}
        aria-label="Dismiss notification"
        className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center rounded-full text-current/70 hover:bg-current/10 hover:text-current text-sm leading-none"
      >
        ×
      </button>
      {toast.category && (
        <div className="text-[9px] font-extrabold uppercase tracking-wide opacity-70 mb-0.5">{toast.category}</div>
      )}
      <span className="mr-1.5">{toast.important ? '❗' : TONE_ICON[toast.tone]}</span>
      {toast.message.replace(/^BREAKING\n/, '').split('\n').join(' ')}
    </div>
  );
}

export function ToastStack({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  const visible = toasts.slice(-MAX_VISIBLE);
  if (visible.length === 0) return null;
  return (
    <div className="fixed top-[15rem] left-3 right-3 lg:top-auto lg:bottom-[11rem] lg:left-10 lg:right-auto z-50 flex flex-col gap-2 lg:w-[300px] pointer-events-none [&>*]:pointer-events-auto max-lg:[&>*:not(:last-child)]:hidden lg:[&>*:nth-last-child(n+3)]:hidden">
      {visible.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
