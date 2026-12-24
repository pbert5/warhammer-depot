import { useMemo, useState } from 'react';
import { ArrowDown, Coins, ShoppingBag, X } from 'lucide-react';
import { Button, Card, SectionHeader } from '@/components/ui';
import { EquipmentBrowser } from './equipment-browser';
import type { Gang, Item } from './model';
import { buyItem, moveEquipmentToStash, moveStashItem, sellStashItem } from './transactions';

interface Props {
  gang: Gang;
  initialItem?: string;
  onSave: (gang: Gang) => void;
  onCancel: () => void;
}

export function TradingPost({ gang, initialItem, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState(gang);
  const [destination, setDestination] = useState('');
  const [salePrices, setSalePrices] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState('');
  const fighters = useMemo(
    () =>
      draft.fighters.filter((fighter) => fighter.status !== 'Dead' && fighter.status !== 'Retired'),
    [draft.fighters]
  );
  const target = fighters.find((fighter) => fighter.id === destination);
  const capacity = 200 - (target?.equipment ?? draft.stash).length;
  const buy = (item: Item, quantity: number) => {
    const next = buyItem(draft, item, quantity, destination);
    setFeedback(
      next === draft
        ? 'Check quantity, capacity and credits.'
        : 'Added ' + quantity + ' × ' + item.name + ' to ' + (target?.name ?? 'the stash') + '.'
    );
    setDraft(next);
  };
  const total = draft.stash.reduce((sum, item) => sum + item.cost, 0);
  return (
    <div className="grid min-w-0 gap-5 text-sm text-body [overflow-wrap:anywhere]">
      <Card className="grid gap-3" padding="sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <Coins size={17} className="text-accent" /> Credits on hand
          </div>
          <span className="font-mono text-lg font-bold text-accent">{draft.credits} cr</span>
        </div>
        <p className="text-xs text-muted">
          Check the edition, market and gang restrictions before buying. Save to apply purchases,
          sales and transfers.
        </p>
        <label className="grid min-w-0 gap-1 font-medium">
          Add purchases to
          <select
            aria-label="Purchase destination"
            className="input-base min-w-0"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
          >
            <option value="">Gang stash</option>
            {fighters.map((fighter) => (
              <option
                disabled={fighter.equipment.length >= 200}
                key={fighter.id}
                value={fighter.id}
              >
                {fighter.name}
              </option>
            ))}
          </select>
        </label>
      </Card>
      {feedback && (
        <p role="status" className="text-sm text-body">
          {feedback}
        </p>
      )}
      <EquipmentBrowser
        initialItem={initialItem}
        credits={draft.credits}
        capacity={capacity}
        onAdd={buy}
        action="Buy"
        tradingPost
      />
      <section className="grid gap-2">
        <SectionHeader title="Stash" count={draft.stash.length} />
        {draft.stash.length === 0 && <p className="text-sm text-muted">Your stash is empty.</p>}
        {draft.stash.map((item, index) => (
          <Card key={`${item.name}-${index}`} className="grid gap-2" padding="sm">
            <div className="flex items-center gap-2">
              <ShoppingBag size={15} className="text-muted" />
              <span className="min-w-0 flex-1 font-medium">{item.name}</span>
              <span>{item.cost} cr</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {fighters.length > 0 && (
                <select
                  aria-label={`Move ${item.name} to fighter`}
                  className="input-base min-w-0 basis-full"
                  value=""
                  onChange={(event) => {
                    const fighterId = event.target.value;
                    if (fighterId) {
                      setDraft((current) => moveStashItem(current, index, fighterId));
                      setSalePrices({});
                      setFeedback('');
                    }
                  }}
                >
                  <option value="">Move to fighter…</option>
                  {fighters.map((fighter) => (
                    <option
                      disabled={fighter.equipment.length >= 200}
                      key={fighter.id}
                      value={fighter.id}
                    >
                      {fighter.name}
                    </option>
                  ))}
                </select>
              )}
              <input
                aria-label={`Sale price for ${item.name}`}
                className="input-base w-24"
                type="number"
                min="0"
                max="9999999"
                placeholder="Sale cr"
                value={salePrices[index] ?? ''}
                onChange={(event) =>
                  setSalePrices((prices) => ({ ...prices, [index]: event.target.value }))
                }
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={
                  !/^\d+$/.test(salePrices[index] ?? '') ||
                  draft.credits + Number(salePrices[index]) > 9999999
                }
                onClick={() => {
                  const price = Number(salePrices[index]);
                  setDraft((current) => sellStashItem(current, index, price));
                  setSalePrices({});
                  setFeedback('');
                }}
              >
                Sell
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={`Remove ${item.name}`}
                onClick={() => {
                  setDraft((current) => ({
                    ...current,
                    stash: current.stash.filter((_, position) => position !== index)
                  }));
                  setSalePrices({});
                  setFeedback('');
                }}
              >
                <X size={15} />
              </Button>
            </div>
          </Card>
        ))}
      </section>
      {fighters.map((fighter) => (
        <section className="grid gap-2" key={fighter.id}>
          <SectionHeader title={fighter.name + ' equipment'} count={fighter.equipment.length} />
          {fighter.equipment.map((item, index) => (
            <div
              className="flex items-center gap-2 border-b border-border-subtle py-2"
              key={`${item.name}-${index}`}
            >
              <span className="flex-1">{item.name}</span>
              <span>{item.cost} cr</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={draft.stash.length >= 200}
                aria-label={`Move ${item.name} to stash`}
                onClick={() => {
                  setFeedback('');
                  setDraft(moveEquipmentToStash(draft, fighter.id, index));
                }}
              >
                <ArrowDown size={15} /> To stash
              </Button>
            </div>
          ))}
        </section>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
        <span className="text-xs text-muted">Stash value {total} cr</span>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={() => onSave(draft)}>
            Save Trading Post
          </Button>
        </div>
      </div>
    </div>
  );
}
