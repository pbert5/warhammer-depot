import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ToggleSwitch } from '@/components/ui';
import { useConfiguration } from './Provider';
import { puppyLevel, puppySound } from './puppy-sound';
import './puppy-net.css';

export function PuppySwitch() {
  const { values, personal, profileId, savePersonal, loading } = useConfiguration();
  const [saving, setSaving] = useState(false);
  if (values.visualTheme !== 'Transfem Puppygirl') return null;

  const enabled = personal.values.puppyExtreme === 'true';
  async function change(next: boolean) {
    if (next) puppySound('click', puppyLevel(profileId));
    setSaving(true);
    try {
      await savePersonal({
        ...personal,
        values: { ...personal.values, puppyExtreme: String(next) }
      });
    } catch {
      // ConfigurationLink announces the profile error and keeps the saved choice.
    } finally {
      setSaving(false);
    }
  }

  return (
    <fieldset
      data-puppy-original=""
      className="puppy-mode surface-card"
      disabled={loading || !profileId || saving}
    >
      <div className="flex items-center gap-3">
        <Sparkles className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <strong>Extreme Puppygirl</strong>
          <p className="text-sm text-muted">
            {enabled
              ? 'PuppyNet is online! Turn off for regular Puppygirl. ₍ᐢ. .ᐢ₎'
              : 'Unleash the trans LOLcats, surprise puppies, glitter, adjustable sound effects and uwu talk.'}
          </p>
        </div>
        <ToggleSwitch label="" ariaLabel="Extreme Puppygirl" enabled={enabled} onChange={change} />
      </div>
    </fieldset>
  );
}
