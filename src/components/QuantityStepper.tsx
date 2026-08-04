import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

/** Free-form share-quantity picker shared by every Buy/Sell surface -- replaces
 *  the old fixed 10%/25%/50% buttons so the player always chooses an exact
 *  number of shares, clamped to what they can actually afford/hold. Styled as
 *  a tactile game control (rounded, filled, springy press) rather than plain
 *  bordered HTML buttons. */
export function QuantityStepper({
  max,
  tone,
  actionLabel,
  helperText,
  disabled,
  onExecute,
}: {
  max: number;
  tone: 'buy' | 'sell';
  actionLabel: string;
  helperText: string;
  disabled?: boolean;
  onExecute: (qty: number) => void;
}) {
  const [qty, setQty] = useState(max > 0 ? 1 : 0);

  // keep the picked quantity valid as the affordable/held max changes turn to turn
  useEffect(() => {
    setQty((q) => Math.max(max > 0 ? 1 : 0, Math.min(q, max)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [max]);

  const clamp = (n: number) => Math.max(0, Math.min(max, Math.floor(n) || 0));
  const canExecute = !disabled && max > 0 && qty > 0 && qty <= max;
  const toneBg = tone === 'buy' ? 'bg-good text-white' : 'bg-bad text-white';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <motion.button
          type="button"
          disabled={disabled || max <= 0}
          onClick={() => setQty((q) => clamp(q - 1))}
          whileTap={{ scale: 0.9 }}
          transition={{ duration: 0.15 }}
          className="rounded-full bg-arcade-gray text-arcade-ink w-9 h-9 flex-none text-base font-bold disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label={`Decrease ${actionLabel} quantity`}
        >
          −
        </motion.button>
        <input
          type="number"
          min={0}
          max={max}
          value={qty}
          disabled={disabled || max <= 0}
          onChange={(e) => setQty(clamp(Number(e.target.value)))}
          className="w-16 text-center rounded-xl border border-arcade-border bg-arcade-surface px-1 py-2 text-sm font-bold disabled:opacity-40"
          aria-label={`${actionLabel} quantity`}
        />
        <motion.button
          type="button"
          disabled={disabled || max <= 0}
          onClick={() => setQty((q) => clamp(q + 1))}
          whileTap={{ scale: 0.9 }}
          transition={{ duration: 0.15 }}
          className="rounded-full bg-arcade-gray text-arcade-ink w-9 h-9 flex-none text-base font-bold disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label={`Increase ${actionLabel} quantity`}
        >
          +
        </motion.button>
        <button
          type="button"
          disabled={disabled || max <= 0}
          onClick={() => setQty(max)}
          className="ml-auto text-[11px] font-bold text-primary disabled:opacity-40 disabled:text-arcade-muted"
        >
          Max
        </button>
      </div>
      <div className="text-[11px] text-arcade-muted">{helperText}</div>
      <motion.button
        type="button"
        disabled={!canExecute}
        onClick={() => onExecute(qty)}
        whileHover={canExecute ? { scale: 1.02 } : {}}
        whileTap={canExecute ? { scale: 0.96 } : {}}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className={`rounded-xl shadow-sm py-3 text-sm font-bold ${toneBg} disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        {tone === 'buy' ? '▲' : '▼'} {actionLabel} {qty > 0 ? qty : ''} {qty === 1 ? 'share' : 'shares'}
      </motion.button>
    </div>
  );
}
