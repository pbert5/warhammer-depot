const clips = {
  click: new URL('./click.wav', import.meta.url).href,
  woof: new URL('./woof.wav', import.meta.url).href
};
const muteKey = (id: string) => 'depot:puppy-muted:' + id;
let playing: HTMLAudioElement | undefined;
let nextCue = 0;
let nextWoof = 0;

export function puppyMuted(profileId: string) {
  try {
    return localStorage.getItem(muteKey(profileId)) === 'true';
  } catch {
    return false;
  }
}

export function savePuppyMute(profileId: string, muted: boolean) {
  if (muted) playing?.pause();
  try {
    localStorage.setItem(muteKey(profileId), String(muted));
  } catch {
    // The mounted control still works if browser storage is unavailable.
  }
}

export function puppySound(cue: keyof typeof clips) {
  const now = performance.now();
  if (now < nextCue || (cue === 'woof' && now < nextWoof)) return;
  nextCue = now + 320;
  if (cue === 'woof') nextWoof = now + 1300;
  playing?.pause();
  playing = new Audio(clips[cue]);
  playing.volume = cue === 'click' ? 0.14 : 0.2;
  playing.playbackRate = 0.94 + Math.random() * 0.12;
  void playing.play().catch(() => {
    // Browser audio policy or offline assets must never interrupt the action.
  });
}

// Listen for explicit actions only. No hover, typing, page load or mascot audio.
export function puppyAction(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button, [role="button"], [role="switch"], nav a');
  if (!button || button.matches(':disabled,[aria-disabled=true]')) return;
  const label = (button.getAttribute('aria-label') || button.textContent || '').trim();
  if (/^(?:pet the puppy|add|adopt|create|cweate|duplicate|bookmark|new|nyew)\b/i.test(label))
    puppySound('woof');
  else if (
    /^(?:save|apply|copy|fetch|confirm|update|export|import|roll|woll|shuffle|share|pin)\b/i.test(
      label
    ) ||
    button.matches('nav a,[role=switch]')
  )
    puppySound('click');
}
