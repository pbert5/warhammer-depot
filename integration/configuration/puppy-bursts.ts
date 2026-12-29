import './puppy-bursts.css';
import pats from './messages/pats.json';
import { shuffleMessages } from './messages/shuffle';

const glyphs = ['✦', '✧', '♡', '♥', '🐾', '☆', '૮₍ ˶ᵔ ᵕ ᵔ˶ ₎ა', 'uwu', 'owo', '✨'];
const kinds = ['heart', 'star', 'paw', 'bow', 'sparkle'] as const;

/** Attach gentle, pointer-triggered stickers to Extreme PuppyNet. */
export function attachBursts(): () => void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Only the short exclamations fit alongside the original confetti on phones.
  const words = shuffleMessages(pats.filter((reply) => reply.length <= 13));
  let count = 0;
  let last = 0;
  const onPointer = (event: PointerEvent) => {
    if (reduce.matches || document.documentElement.hasAttribute('data-puppy-paused')) return;
    const target = event.target;
    // Keep bursts off the settings controls, pets and confirmation prompts.
    if (!(target instanceof Element) || target.closest('[data-puppy-original]') !== null) return;
    const now = performance.now();
    if (now - last < 110) return;
    last = now;
    const burst = document.createElement('span');
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    burst.className = `puppy-burst puppy-burst--${kind}`;
    const word = count % 2 === 0;
    burst.textContent = word ? words[(count / 2) % words.length] : glyphs[Math.floor(Math.random() * glyphs.length)];
    count++;
    const x = event.clientX + (Math.random() * 24 - 12);
    burst.style.left = `${word ? Math.max(80, Math.min(innerWidth - 80, x)) : x}px`;
    if (word) burst.classList.add('puppy-burst--word');
    burst.style.top = `${event.clientY + (Math.random() * 24 - 12)}px`;
    burst.style.setProperty('--burst-angle', `${Math.round((Math.random() - 0.5) * (word ? 24 : 90))}deg`);
    burst.setAttribute('aria-hidden', 'true');

    document.body.append(burst);
    window.setTimeout(() => burst.remove(), 950);
  };
  document.addEventListener('pointerup', onPointer, true);
  return () => {
    document.removeEventListener('pointerup', onPointer, true);
    document.querySelectorAll('.puppy-burst').forEach((node) => node.remove());
  };
}
