import { useEffect, useLayoutEffect, useState } from 'react';
import { Heart, Pause, Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { ToggleSwitch } from '@/components/ui';
import { useConfiguration } from './Provider';
import { PuppyParade } from './PuppyParade';
import { decoratePuppyText } from './puppy-text';
import { puppyAction, puppyMuted, puppySound, savePuppyMute } from './puppy-sound';
import './puppy-extreme.css';
import './puppy-net.css';

export function PuppySwitch() {
  const { values, personal, profileId, savePersonal, loading } = useConfiguration();
  const [saving, setSaving] = useState(false);
  if (values.visualTheme !== 'Transfem Puppygirl') return null;

  const enabled = personal.values.puppyExtreme === 'true';
  async function change(next: boolean) {
    if (next && !puppyMuted(profileId)) puppySound('click');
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
              : 'Unleash the trans LOLcats, surprise puppies, glitter, soft sound effects and uwu talk.'}
          </p>
        </div>
        <ToggleSwitch label="" ariaLabel="Extreme Puppygirl" enabled={enabled} onChange={change} />
      </div>
    </fieldset>
  );
}

const headlines = [
  'BREAKING NEWS ☆ local puppy promoted to branch manager after fetching one stick',
  'trans rights are non-negotiabark!!',
  'i eated teh rulebook. now i am the law. ฅ^•ﻌ•^ฅ',
  'lost & found ✧ 40,000 tiny hats • no one has claimed them',
  'owo? ur dice have been placed in rice for emotional support',
  'weather report ♡ raining trans cats and very small dogs',
  'please sign my guestbook with ur paw or a legally equivalent bean'
];

export function PuppyNet() {
  const { profileId } = useConfiguration();
  const [muted, setMuted] = useState(() => puppyMuted(profileId));
  const [showPet, setShowPet] = useState(false);
  const [paused, setPaused] = useState(false);
  const [pets, setPets] = useState(0);
  useEffect(() => {
    if (muted) return;
    document.addEventListener('click', puppyAction, true);
    return () => document.removeEventListener('click', puppyAction, true);
  }, [muted]);

  useEffect(() => {
    if (!pets) return;
    setShowPet(true);
    const timer = window.setTimeout(() => setShowPet(false), 1900);
    return () => window.clearTimeout(timer);
  }, [pets]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.puppyExtreme = 'true';
    const restore = decoratePuppyText(document.body);
    return () => {
      restore();
      delete root.dataset.puppyExtreme;
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-puppy-paused', paused);
    return () => root.removeAttribute('data-puppy-paused');
  }, [paused]);

  useEffect(() => {
    if (paused) return;
    function sparkle(event: PointerEvent) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const star = document.createElement('span');
      star.className = 'puppy-poof';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = ['✧', '♥', '✦', '♡'][Math.floor(Math.random() * 4)];
      star.style.left = event.clientX + 'px';
      star.style.top = event.clientY + 'px';
      document.body.append(star);
      star.onanimationend = () => star.remove();
    }
    document.addEventListener('pointerdown', sparkle);
    return () => {
      document.removeEventListener('pointerdown', sparkle);
      document.querySelectorAll('.puppy-poof').forEach((star) => star.remove());
    };
  }, [paused]);

  return (
    <div data-puppy-original="" className="puppynet">
      <div className="puppynet-bar">
        <strong className="puppynet-brand">
          PuppyNet<span> ’98</span>
        </strong>
        <div className="puppynet-news" aria-hidden="true">
          {[0, 1].map((copy) => (
            <span key={copy}>{headlines.join('　 ✦　 ')}　♡　</span>
          ))}
        </div>
        <button
          type="button"
          aria-label={`Pet the puppy. ${pets} pets`}
          title="Pet the puppy!"
          onClick={() => setPets((count) => count + 1)}
          className="puppynet-counter"
        >
          <Heart size={15} fill="currentColor" aria-hidden="true" />
          <span>{String(pets).padStart(4, '0')}</span>
        </button>
        <button
          type="button"
          title={muted ? 'Unmute puppy sounds' : 'Mute puppy sounds'}
          aria-label={muted ? 'Unmute puppy sounds' : 'Mute puppy sounds'}
          onClick={() => {
            savePuppyMute(profileId, !muted);
            setMuted(!muted);
            if (muted) puppySound('click');
          }}
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <button
          type="button"
          className="puppynet-pause"
          aria-label={paused ? 'Resume puppy animations' : 'Pause puppy animations'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
          {paused ? 'Resume' : 'Pause'}
        </button>
      </div>
      {showPet && (
        <div key={pets} className="puppynet-pet" role="status">
          {
            [
              'arf! a new high score!',
              'omg omg a HEAD PAT',
              'tail.exe has stopped responding',
              'bork bork, ur my favowite!'
            ][(pets - 1) % 4]
          }
        </div>
      )}
      <PuppyParade />
    </div>
  );
}
