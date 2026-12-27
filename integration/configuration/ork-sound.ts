// Each sample is gain-matched independently. Only one cue may play at a time.
const sounds = {
  clank: [new URL('./ork-clank.wav', import.meta.url).href, 0.46],
  ratchet: [new URL('./ork-ratchet.wav', import.meta.url).href, 0.67],
  spring: [new URL('./ork-spring.wav', import.meta.url).href, 0.62],
  horn: [new URL('./ork-horn.wav', import.meta.url).href, 0.36],
  dakka: [new URL('./ork-dakka.wav', import.meta.url).href, 0.4],
  squig: [new URL('./ork-squig.wav', import.meta.url).href, 0.23],
  boost: [new URL('./ork-boost.wav', import.meta.url).href, 0.19]
} as const;
type Sound = keyof typeof sounds;
const taps = ['clank', 'ratchet', 'spring', 'dakka', 'horn'] as const;
const key = (id: string) => 'depot:ork-level:' + id;
let playing: HTMLAudioElement | undefined;
let ready = 0;

export function orkLevel(id: string) {
  try {
    const saved = localStorage.getItem(key(id));
    if (saved !== null && /^(?:\d|10)$/.test(saved)) return Number(saved);
  } catch {
    /* Storage unavailable. */
  }
  return 5;
}

export function stopOrkSound() {
  playing?.pause();
  playing = undefined;
  ready = 0;
}

export function saveOrkLevel(id: string, level: number) {
  if (!level) stopOrkSound();
  try {
    localStorage.setItem(key(id), String(level));
  } catch {
    /* Session only. */
  }
}

export function orkSound(cue: Sound | 'tap', level: number) {
  if (!level) return;
  const now = performance.now();
  if (cue !== 'boost' && cue !== 'squig' && now < ready) return;
  ready = now + (cue === 'boost' ? 900 : 360 - 30 * level);
  const iron = document.documentElement.dataset.orkFinish === 'rust';
  const variants = iron ? (['clank', 'ratchet', 'dakka'] as const) : taps;
  const sound =
    cue === 'tap'
      ? variants[Math.floor(Math.random() * Math.ceil((level * variants.length) / 10))]
      : cue;
  const [url, gain] = sounds[sound];
  playing?.pause();
  playing = new Audio(url);
  playing.volume = (gain * level) / 10;
  playing.preservesPitch = false;
  playing.playbackRate =
    sound === 'boost'
      ? 1
      : (iron ? 0.82 : 1) + (Math.floor(Math.random() * (2 * level + 1)) - level) * 0.027;
  void playing.play().catch(() => {
    /* The browser may block audio playback. */
  });
}

export function orkAction(event: MouseEvent, level: number) {
  if (
    !(event.target instanceof Element) ||
    event.target.closest('.ork-volume,.ork-parade,.ork-krump')
  )
    return;
  const control = event.target.closest(
    'button,a,summary,select,input,[role=button],[role=switch],[role=tab],[role=radio],[role=checkbox]'
  );
  if (control?.matches(':disabled,[aria-disabled=true],input[type=range]')) return;
  const action = (control?.getAttribute('aria-label') || control?.textContent || '').trim();
  if (level >= 2 && /^(add|create|build|new|bolt on|chuck|loot)\b/i.test(action))
    orkSound('dakka', level);
  else if (
    level >= 3 &&
    /^(save|apply|stash|ram|smash|update|confirm|export|import)\b/i.test(action)
  )
    orkSound('ratchet', level);
  else if (
    level === 10 ||
    (level >= 7 && control) ||
    (level >= 5 && control?.matches('nav a,[role=switch],select'))
  )
    orkSound('tap', level);
}
