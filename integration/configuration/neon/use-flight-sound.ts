import { createContext, useCallback, useLayoutEffect, useRef } from 'react';
import { clamp } from './flight-motion';
import { clipPicker, flightMix, type FlightCue } from './flight-sound';

export const FlightSound = createContext<((cue: FlightCue) => void) | undefined>(undefined);
const soundBank = new URL('./flight-effects.wav', import.meta.url).href;

function createPlayer(context: AudioContext, level: number) {
  const pick = clipPicker();
  const output = context.createGain();
  output.connect(context.destination);
  const volume = (value: number) => { output.gain.value = value * 0.032; };
  volume(level);

  // One request and one decode per scene. Don't replay a backlog of collisions
  // if the first gesture has to wait for the samples to arrive.
  const ready = fetch(soundBank)
    .then(response => response.arrayBuffer())
    .then(bytes => context.decodeAudioData(bytes))
    .catch(() => undefined);
  const active = new Set<AudioBufferSourceNode>();
  const next = new Map<FlightCue['kind'], number>();

  async function play(cue: FlightCue) {
    const at = performance.now();
    const ambient = cue.kind === 'wall' || cue.kind === 'bump' || cue.kind === 'split';
    if (document.hidden || at < (next.get(cue.kind) ?? 0)) return;
    next.set(cue.kind, at + (ambient ? 45 : 25));
    const bank = await ready;
    if (!bank || document.hidden || context.state !== 'running'
      || performance.now() - at > (ambient ? 100 : 400)) return;
    // Leave room for the player's grab and release even during a chain reaction.
    if (active.size >= (ambient ? 7 : 10)) return;
    const mix = flightMix(cue);
    const now = context.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const gain = mix.gain / Math.sqrt(1 + active.size * 0.35);

    function voice(spark: boolean) {
      const clip = pick(spark ? 'spark' : cue.kind);
      const start = now + (spark ? 0.016 : 0);
      const rate = clamp(mix.rate * jitter * (spark ? 1.16 : 1), 0.62, 1.85);
      const end = start + Math.min(0.16, clip.duration * 0.65 / rate);
      const source = context.createBufferSource();
      source.buffer = bank!;
      source.playbackRate.setValueAtTime(rate, start);
      source.playbackRate.exponentialRampToValueAtTime(clamp(rate * mix.bend, 0.5, 2.2), end);
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = spark ? 10500 : mix.cutoff;
      const pan = context.createStereoPanner();
      pan.pan.setValueAtTime(mix.pan * 0.68, start);
      pan.pan.linearRampToValueAtTime(clamp(mix.pan * 0.68 + mix.travel * 0.6, -1, 1), end);
      const level = context.createGain();
      level.gain.value = gain * (spark ? mix.spark : 1);
      source.connect(filter).connect(pan).connect(level).connect(output);
      source.onended = () => active.delete(source);
      source.start(start, clip.offset, clip.duration);
      active.add(source);
    }

    voice(false);
    if (mix.spark > 0.025) voice(true);
  }

  function stop() {
    for (const source of active) source.stop();
    active.clear();
    next.clear();
  }

  return { context, play, volume, stop };
}

export function useFlightSound(level: number) {
  const player = useRef<ReturnType<typeof createPlayer> | null>(null);
  const volume = useRef(level);
  const enabled = level > 0;
  useLayoutEffect(() => {
    volume.current = level;
    player.current?.volume(level);
  }, [level]);

  useLayoutEffect(() => {
    if (!enabled || typeof AudioContext === 'undefined') return;

    function unlock() {
      if (document.hidden) return;
      try {
        player.current ??= createPlayer(new AudioContext(), volume.current);
        const { context } = player.current;
        if (context.state === 'suspended') void context.resume().catch(() => {});
      } catch {
        // A browser may deny audio while still allowing normal interaction.
      }
    }
    function visibility() {
      if (document.hidden) player.current?.stop();
    }
    if (navigator.userActivation?.hasBeenActive) unlock();
    const gestures = ['pointerdown', 'keydown', 'touchend', 'click'];
    for (const type of gestures) document.addEventListener(type, unlock, true);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      for (const type of gestures) document.removeEventListener(type, unlock, true);
      document.removeEventListener('visibilitychange', visibility);
      player.current?.stop();
      void player.current?.context.close().catch(() => {});
      player.current = null;
    };
  }, [enabled]);

  return useCallback((cue: FlightCue) => {
    // Failure to play a sound must never interrupt a pointer or simulation step.
    void player.current?.play(cue).catch(() => {});
  }, []);
}
