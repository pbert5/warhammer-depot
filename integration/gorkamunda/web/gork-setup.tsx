import { useState } from 'react';
import { doctrine, orks, paints, philosophies } from './gork';
import { Glyph } from './glyph';
import { ContextButton } from '../necromunda/context';
import { GorkText } from './gork-text';

export function MobSetup({ house, initial }: { house: string; initial?: string }) {
  const ork = house === orks;
  const [choice, choose] = useState(initial?.split(' · ')[0] ?? '');
  const [paint, tint] = useState(initial?.split(' · ')[1] ?? '');
  const variant = ork ? choice + ' · ' + paint : choice;
  const locked = !!initial && !!doctrine(initial);
  const choiceLabel = ork ? 'Allegiance' : 'Revolutionary philosophy';
  const effect = doctrine(variant);
  return (
    <fieldset className="grid gap-3 rounded-sm border border-border-accent bg-surface-accent p-3">
      <legend className="type-label px-1 text-accent">
        <Glyph kind="gang" name={house} /> Gorkamunda · N26
      </legend>
      <label className="grid gap-1 font-medium">
        <span>
          <Glyph kind="rule" name={choice || choiceLabel} /> {choiceLabel}
        </span>
        <select
          className="input-base"
          required
          disabled={locked}
          value={choice}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="" disabled>
            Choose one…
          </option>
          {(ork ? ['Gork', 'Mork'] : Object.keys(philosophies)).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {ork && (
        <label className="grid gap-1 font-medium">
          <span>
            <Glyph kind="equipment" name={paint ? `${paint} Warpaint` : 'Warpaint'} /> Warpaint
          </span>
          <select
            className="input-base"
            required
            disabled={locked}
            value={paint}
            onChange={(e) => tint(e.target.value)}
          >
            <option value="" disabled>
              Choose a colour…
            </option>
            {Object.keys(paints).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      )}
      <input type="hidden" name="variant" value={variant} />
      {choice && effect && (
        <ContextButton
          className="text-left text-sm text-body hover:underline"
          info={{
            title: variant || choiceLabel,
            subject: 'Gorkamorkamunda ’26 · Mob setup',
            details: <GorkText text={effect} />
          }}
        >
          {effect}
        </ContextButton>
      )}
      <p className="text-xs text-muted">
        These choices stay with the mob for the campaign. Teef replace credits and Skars replace XP.
      </p>
    </fieldset>
  );
}
