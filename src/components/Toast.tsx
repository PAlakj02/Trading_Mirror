export interface ToastItem {
  id: string;
  tone: 'good' | 'bad' | 'neutral';
  message: string;
}

const TONE_STYLE: Record<ToastItem['tone'], string> = {
  good: 'border-good bg-good-dim text-good',
  bad: 'border-bad bg-bad-dim text-bad',
  neutral: 'border-border bg-surface text-ink',
};

const TONE_ICON: Record<ToastItem['tone'], string> = { good: '📈', bad: '📉', neutral: '📰' };

export function ToastStack({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 z-40 flex flex-col gap-2 max-w-xs w-full">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`anim-toast-in rounded-xl border px-3 py-2.5 text-xs font-medium shadow-sm whitespace-pre-line leading-snug ${TONE_STYLE[t.tone]}`}
        >
          <span className="mr-1.5">{TONE_ICON[t.tone]}</span>
          {t.message}
        </div>
      ))}
    </div>
  );
}
