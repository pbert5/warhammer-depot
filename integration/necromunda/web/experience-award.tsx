import { useState } from 'react';
import { Button } from '@/components/ui';
import type { Fighter } from './model';

export function ExperienceAward({
  fighter,
  busy,
  onSave,
  onCancel
}: {
  fighter: Fighter;
  busy: boolean;
  onSave: (total: number) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState('1');
  const available = 9999999 - fighter.xp;
  const gained = Number(amount);
  const valid = /^\d+$/.test(amount) && gained > 0 && gained <= available;
  const total = fighter.xp + gained;
  return (
    <form
      className="grid min-w-0 gap-4 text-sm"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && !busy) onSave(total);
      }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <strong className="min-w-0 [overflow-wrap:anywhere]">{fighter.name}</strong>
        <span className="shrink-0 font-mono text-muted">{fighter.xp} XP</span>
      </div>
      <fieldset disabled={busy} className="grid min-w-0 gap-2">
        <legend className="type-label mb-2">XP earned</legend>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 5].map((value) => (
            <Button
              key={value}
              type="button"
              variant={valid && gained === value ? 'default' : 'secondary'}
              aria-pressed={valid && gained === value}
              disabled={value > available}
              onClick={() => setAmount(String(value))}
            >
              +{value}
            </Button>
          ))}
        </div>
        <label className="flex items-center justify-between gap-2 text-body">
          Amount to add
          <input
            className="input-base w-28 text-right tabular-nums"
            type="text"
            inputMode="numeric"
            value={amount}
            aria-invalid={!valid}
            aria-describedby="xp-preview"
            onFocus={(event) => event.target.select()}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
      </fieldset>
      <div id="xp-preview" role="status" className="rounded-sm bg-surface-muted p-3">
        {valid ? (
          <div className="flex flex-wrap items-baseline justify-between gap-1 tabular-nums">
            <span>New total</span>
            <span>
              {fighter.xp} + {gained} = <strong className="text-accent">{total} XP</strong>
            </span>
          </div>
        ) : (
          <p className="text-danger-fg">
            {available
              ? 'Enter a whole number from 1 to ' + available + '.'
              : 'This fighter has reached the XP limit.'}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || !valid}>
          {busy ? 'Saving…' : valid ? 'Add ' + gained + ' XP' : 'Add XP'}
        </Button>
      </div>
    </form>
  );
}
