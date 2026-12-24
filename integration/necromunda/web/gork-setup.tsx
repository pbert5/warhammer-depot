import { useState } from 'react';
import { doctrine, orks, paints, philosophies } from './gork';

export function MobSetup({ house, initial }: { house: string; initial?: string }) {
  const ork = house === orks;
  const [choice, choose] = useState(initial?.split(' · ')[0] ?? '');
  const [paint, tint] = useState(initial?.split(' · ')[1] ?? '');
  const variant = ork ? choice + ' · ' + paint : choice;
  const locked = !!initial && !!doctrine(initial);
  return (
    <fieldset className="grid gap-3 rounded-sm border border-border-accent bg-surface-accent p-3">
      <legend className="type-label px-1 text-accent">Gorkamunda · N26</legend>
      <label className="grid gap-1 font-medium">
        {ork ? 'Allegiance' : 'Revolutionary philosophy'}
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
          Warpaint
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
      {choice && doctrine(variant) && <p>{doctrine(variant)}</p>}
      <p className="text-xs text-muted">
        These choices stay with the mob for the campaign. Teef replace credits and Skars replace XP.
      </p>
    </fieldset>
  );
}
