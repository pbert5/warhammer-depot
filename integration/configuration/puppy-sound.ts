// Calibrate the different recordings independently so a squeak is never
// startlingly louder than a key tap. No background or automatic playback.
const clips = {
  click: [new URL('./click.wav', import.meta.url).href, 0.32],
  keys: [new URL('./keys.wav', import.meta.url).href, 0.17],
  bubble: [new URL('./bubble.wav', import.meta.url).href, 0.12],
  zap: [new URL('./zap.wav', import.meta.url).href, 0.35],
  squeak: [new URL('./squeak.wav', import.meta.url).href, 0.11],
  woof: [new URL('./woof.wav', import.meta.url).href, 0.4],
  merge: [new URL('./neon/merge.wav', import.meta.url).href, 0.65],
  cat: [new URL('./neon.wav', import.meta.url).href, 0.19]
} as const;
type Cue = keyof typeof clips;
const taps = ['click', 'keys', 'bubble', 'zap', 'squeak'] as const;
const levelKey = (id: string) => 'depot:puppy-level:' + id;
let playing: HTMLAudioElement | undefined;
let nextCue = 0;
let nextWoof = 0;

export function puppyLevel(profileId: string) {
  try {
    const saved = localStorage.getItem(levelKey(profileId));
    if (saved !== null && /^(?:\d|10)$/.test(saved)) return Number(saved);
    return localStorage.getItem('depot:puppy-muted:' + profileId) === 'true' ? 0 : 5;
  } catch {
    return 5;
  }
}

export function stopPuppySound() {
  playing?.pause();
  playing = undefined;
  nextCue = nextWoof = 0;
}

export function savePuppyLevel(profileId: string, level: number) {
  if (!level) stopPuppySound();
  try {
    localStorage.setItem(levelKey(profileId), String(level));
  } catch {
    /* The slider still works in private browsing. */
  }
}

export function puppySound(cue: Cue, level: number) {
  if (!level) return;
  const now = performance.now();
  if (cue !== 'cat' && cue !== 'merge' && now < nextCue) return;
  if (cue === 'woof' && now < nextWoof) {
    if (level < 7) return;
    cue = 'click';
  }
  nextCue = now + (cue === 'cat' && level < 10 ? 1500 : 360 - level * 30);
  if (cue === 'woof') nextWoof = now + 1600 - level * 100;
  // Five distinct samples x 21 pitch/speed steps at full intensity.
  if (cue === 'click' && level > 5) cue = taps[Math.floor(Math.random() * (level - 5))];
  const [url, volume] = clips[cue];
  playing?.pause();
  playing = new Audio(url);
  playing.preservesPitch = false;
  playing.playbackRate =
    cue === 'cat' ? 1 : 1 + (Math.floor(Math.random() * (2 * level + 1)) - level) * 0.028;
  playing.volume = (volume * level) / 10;
  void playing.play().catch(() => {
    /* Browser autoplay policy or offline assets. */
  });
}

export function puppyAction(event: MouseEvent, level: number) {
  if (!(event.target instanceof Element) || !level) return;
  if (event.target.closest('.puppy-parade, .puppynet-volume, .neon-scene__actor')) return;
  const control = event.target.closest(
    'button,a,summary,select,input,[role=button],[role=switch],[role=tab],[role=radio],[role=checkbox]'
  );
  if (control?.matches(':disabled,[aria-disabled=true],input[type=range]')) return;
  const label = (control?.getAttribute('aria-label') || control?.textContent || '').trim();
  if (
    /^pet\b/i.test(label) ||
    (level >= 2 && /^(?:add|adopt|create|cweate|duplicate|bookmark|new|nyew)\b/i.test(label))
  )
    puppySound('woof', level);
  else if (
    level === 10 ||
    (level >= 7 && control) ||
    (level >= 5 && control?.matches('nav a,[role=switch],select')) ||
    (level >= 3 &&
      /^(?:save|apply|copy|fetch|confirm|update|export|import|roll|woll|shuffle|share|pin)\b/i.test(
        label
      ))
  )
    puppySound('click', level);
}
