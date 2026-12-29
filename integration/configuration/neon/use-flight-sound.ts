import { createContext, useCallback, useLayoutEffect, useRef } from 'react';
import { clamp } from './flight-motion';
import { clipPicker, flightMix, takePicker, type Bank, type FlightCue } from './flight-sound';
import { renderSignature, signatureCount, signatureRate } from './sprite-sound';
import { spriteVoice, voices } from './sprite-voices';

export const FlightSound = createContext<((cue: FlightCue) => void) | undefined>(undefined);
const banks: Record<Bank, string> = {
  bump: new URL('./flight-effects/bump.wav', import.meta.url).href,
  wall: new URL('./flight-effects/wall.wav', import.meta.url).href,
  throw: new URL('./flight-effects/throw.wav', import.meta.url).href,
  grab: new URL('./flight-effects/grab.wav', import.meta.url).href,
  drop: new URL('./flight-effects/drop.wav', import.meta.url).href,
  pet: new URL('./flight-effects/pet.wav', import.meta.url).href,
  spark: new URL('./flight-effects/spark.wav', import.meta.url).href,
  split: new URL('./flight-effects/split.wav', import.meta.url).href,
  merge: new URL('./flight-effects/merge.wav', import.meta.url).href,
};

function createPlayer(context: AudioContext, level: number) {
  const pick = clipPicker();
  const draw = takePicker();
  const signatures = new WeakMap<object, AudioBuffer>();
  function signature(id: string, action: object = {}) {
    const existing = signatures.get(action);
    if (existing) return existing;
    const family = spriteVoice(id);
    const voice = voices[family];
    if (!voice) return;
    const samples = renderSignature(voice, draw(family, signatureCount));
    const buffer = context.createBuffer(1, samples.length, signatureRate);
    buffer.getChannelData(0).set(samples);
    signatures.set(action, buffer);
    return buffer;
  }
  const output = context.createGain();
  output.connect(context.destination);
  const volume = (value: number) => { output.gain.value = value * 0.032; };
  volume(level);

  // Share each in-flight decode, and never fetch a bank the scene doesn't use.
  const pending = new Map<Bank, Promise<AudioBuffer | undefined>>();
  function load(kind: Bank) {
    let ready = pending.get(kind);
    if (!ready) {
      ready = fetch(banks[kind])
        .then(response => response.arrayBuffer())
        .then(bytes => context.decodeAudioData(bytes))
        .catch(() => undefined);
      pending.set(kind, ready);
    }
    return ready;
  }
  const gestures = new WeakMap<object, number>();
  let serial = 0;
  function actors(cue: FlightCue) {
    if (cue.kind !== 'bump') return [cue];
    // Prefer the latest grab even when the solver reports the target first.
    const rank = (body: typeof cue.a) => body.action ? gestures.get(body.action) ?? 0 : 0;
    return rank(cue.b) > rank(cue.a) ? [cue.b, cue.a] : [cue.a, cue.b];
  }
  const active = new Set<AudioBufferSourceNode>();
  const next = new Map<FlightCue['kind'], number>();
  let generation = 0;

  async function play(cue: FlightCue) {
    const at = performance.now();
    const current = generation;
    if (cue.kind === 'grab' && cue.action) gestures.set(cue.action, ++serial);
    const ambient = cue.kind === 'wall' || cue.kind === 'bump' || cue.kind === 'split';
    if (document.hidden || at < (next.get(cue.kind) ?? 0)) return;
    next.set(cue.kind, at + (ambient ? 45 : 25));
    const mix = flightMix(cue);
    const [bank, spark] = await Promise.all([
      load(cue.kind), mix.spark > 0.025 ? load('spark') : undefined
    ]);
    if (!bank || current !== generation || document.hidden || context.state !== 'running'
      || performance.now() - at > (ambient ? 100 : 400)) return;
    // Leave room for the player's grab and release even during a chain reaction.
    if (active.size >= (ambient ? 14 : 20)) return;
    const [actor, partner] = actors(cue);
    const now = context.currentTime;
    const gain = mix.gain / Math.sqrt(1 + active.size * 0.19);

    function voice(buffer: AudioBuffer, clip: { offset: number; duration: number },
      volume: number, delay = 0, hot = false) {
      const start = now + delay;
      const rate = clamp(mix.rate * (hot ? 1.16 : 1), 0.62, 1.85);
      const end = start + Math.min(0.16, clip.duration * 0.65 / rate);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.setValueAtTime(rate, start);
      source.playbackRate.exponentialRampToValueAtTime(clamp(rate * mix.bend, 0.5, 2.2), end);
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = hot ? 10500 : mix.cutoff;
      const pan = context.createStereoPanner();
      pan.pan.setValueAtTime(mix.pan * 0.68, start);
      pan.pan.linearRampToValueAtTime(clamp(mix.pan * 0.68 + mix.travel * 0.6, -1, 1), end);
      const level = context.createGain();
      level.gain.value = gain * volume;
      source.connect(filter).connect(pan).connect(level).connect(output);
      source.onended = () => active.delete(source);
      source.start(start, clip.offset, clip.duration);
      active.add(source);
    }

    voice(bank, pick(cue.kind, actor.action), 1);
    if (spark) voice(spark, pick('spark', actor.action), mix.spark, 0.016, true);
    const accent = actor.assetId && signature(actor.assetId, actor.action);
    if (accent) {
      voice(accent, { offset: 0, duration: accent.duration }, partner ? 0.36 : 0.48, 0.008);
    }
    // Let the other sprite answer, but don't double the same split family's voice.
    if (partner?.assetId && partner.action !== actor.action) {
      const reply = signature(partner.assetId, partner.action);
      if (reply) voice(reply, { offset: 0, duration: reply.duration }, 0.28, 0.03);
    }
  }

  function stop() {
    generation++;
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
