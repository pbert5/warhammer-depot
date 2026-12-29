import { createContext, useCallback, useLayoutEffect, useRef } from 'react';
import { clamp } from './flight-motion';
import { clipPicker, flightMix, metalImpact, sizeVolume, takePicker, type Bank, type FlightCue } from './flight-sound';
import { hasVocal, materialFrames, renderSignature, signatureCount, signatureRate } from './sprite-sound';
import type { Material } from './sound-palette';
import { spriteVoice, voices } from './sprite-voices';

export const FlightSound = createContext<((cue: FlightCue) => void) | undefined>(undefined);
const banks: Record<Bank | 'motorcycle', string> = {
  motorcycle: new URL('./flight-materials/motorcycle.wav', import.meta.url).href,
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

const materials: Record<Material, string> = {
  bee: new URL('./flight-materials/bee.wav', import.meta.url).href,
  steel: new URL('./flight-materials/steel.wav', import.meta.url).href,
  engine: new URL('./flight-materials/engine.wav', import.meta.url).href,
  helium: new URL('./flight-materials/helium.wav', import.meta.url).href,
  fiesta: new URL('./flight-materials/fiesta.wav', import.meta.url).href,
  pirate: new URL('./flight-materials/pirate.wav', import.meta.url).href,
  zombie: new URL('./flight-materials/zombie.wav', import.meta.url).href,
  water: new URL('./flight-materials/water.wav', import.meta.url).href,
  growl: new URL('./flight-materials/growl.wav', import.meta.url).href,
  crunch: new URL('./flight-materials/crunch.wav', import.meta.url).href,
  clink: new URL('./flight-materials/clink.wav', import.meta.url).href,
  frosting: new URL('./flight-materials/frosting.wav', import.meta.url).href,
  disco: new URL('./flight-materials/disco.wav', import.meta.url).href,
  heartbeat: new URL('./flight-materials/heartbeat.wav', import.meta.url).href,
  save: new URL('./flight-materials/save.wav', import.meta.url).href,
};

type Selection = { family: string; accents: Map<Bank, AudioBuffer> };

function createPlayer(context: AudioContext, level: number) {
  const pick = clipPicker();
  const draw = takePicker();
  const flights = new WeakMap<object, Map<string, Selection>>();

  // Both the base cut and the two voices belong to this throw and pairing.
  // A different instance of the same class can answer with the same voice.
  function select(action: object, key: string, family: string) {
    const choices = flights.get(action) ?? new Map<string, Selection>();
    let selection = choices.get(key);
    if (!selection) {
      selection = { family, accents: new Map() };
      choices.set(key, selection);
      flights.set(action, choices);
    }
    return selection;
  }

  const details = new Map<Material, Promise<Int16Array | undefined>>();
  function loadDetail(family: string) {
    const name = voices[family]?.material;
    if (!name) return;
    let ready = details.get(name);
    if (!ready) {
      ready = fetch(materials[name]).then(async response => {
        if (!response.ok) return;
        const bytes = await response.arrayBuffer();
        if ((bytes.byteLength - 44) % (materialFrames * 2) === 0) return new Int16Array(bytes, 44);
      }).catch(() => undefined);
      details.set(name, ready);
    }
    return ready;
  }

  function signature(selection: Selection, bank: Bank, detail?: Int16Array) {
    const { family, accents } = selection;
    const voice = voices[family];
    if (!voice) return;
    const existing = accents.get(bank);
    if (existing) return existing;
    const take = draw(family + '/' + bank, signatureCount);
    const samples = renderSignature(voice, bank, take, detail);
    const buffer = context.createBuffer(1, samples.length, signatureRate);
    buffer.getChannelData(0).set(samples);
    accents.set(bank, buffer);
    return buffer;
  }
  const output = context.createGain();
  output.connect(context.destination);
  const volume = (value: number) => { output.gain.value = value * 0.032; };
  volume(level);

  // Share each in-flight decode, and never fetch a bank the scene doesn't use.
  const pending = new Map<keyof typeof banks, Promise<AudioBuffer | undefined>>();
  function load(kind: keyof typeof banks) {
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
  let ungrabbed = 0;
  function actors(cue: FlightCue) {
    if (cue.kind !== 'bump') return [cue];
    // Prefer the latest grab even when the solver reports the target first.
    function rank(action?: object) {
      if (!action) return -Infinity;
      if (!gestures.has(action)) gestures.set(action, --ungrabbed);
      return gestures.get(action)!;
    }
    return rank(cue.a.action) >= rank(cue.b.action) ? [cue.a, cue.b] : [cue.b, cue.a];
  }
  const active = new Set<AudioBufferSourceNode>();
  const next = new Map<FlightCue['kind'], number>();
  let generation = 0;

  async function play(cue: FlightCue) {
    const at = performance.now();
    const current = generation;
    if (cue.kind === 'grab' && cue.action) gestures.set(cue.action, ++serial);
    const ambient = cue.kind === 'wall' || cue.kind === 'bump' || cue.kind === 'split' || cue.kind === 'wheel';
    if (document.hidden || at < (next.get(cue.kind) ?? 0)) return;
    next.set(cue.kind, at + (ambient ? 45 : 25));
    const mix = flightMix(cue);
    const [actor, partner] = actors(cue);
    const family = spriteVoice(actor.assetId ?? '');
    const other = spriteVoice(partner?.assetId ?? '');
    const bike = family === 'biker' ? actor : other === 'biker' ? partner : undefined;
    const solo = cue.kind === 'pet' && hasVocal(voices[family]);
    const metal = bike && (cue.kind === 'wall' || cue.kind === 'bump')
      ? metalImpact(cue.kind === 'wall' ? cue.speed : Math.min(cue.closing, cue.impulse / 2)) : undefined;
    const [bank, spark, detail, otherDetail, hardware] = await Promise.all([
      solo ? undefined : load(cue.kind === 'wheel' ? 'motorcycle' : cue.kind),
      mix.spark > 0.025 ? load('spark') : undefined,
      cue.kind === 'wheel' ? undefined : loadDetail(family), loadDetail(other),
      metal ? load('motorcycle') : undefined
    ]);
    if ((!bank && !solo) || current !== generation || document.hidden || context.state !== 'running'
      || performance.now() - at > (ambient ? 100 : 400)) return;
    // Leave room for the player's grab and release even during a chain reaction.
    if (active.size >= (ambient ? 14 : 20)) return;
    const now = context.currentTime;
    const gain = mix.gain / Math.sqrt(1 + active.size * 0.19);

    function voice(buffer: AudioBuffer, clip: { offset: number; duration: number },
      volume: number, delay = 0, hot = false) {
      const start = now + delay;
      const rate = clamp(mix.rate * (hot ? 1.16 : 1), 0.55, 1.85);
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

    if (cue.kind === 'wheel') {
      if (bank) voice(bank, { offset: 0, duration: 0.1 }, 1);
      return;
    }

    const action = actor.action ?? {};
    const key = partner ? family + '/' + other : family;
    const lead = select(action, key, family);
    const reply = partner && (partner.action !== actor.action || family !== other)
      ? select(action, key + '/reply', other) : undefined;
    const impact = cue.kind === 'bump' || cue.kind === 'wall' || cue.kind === 'drop';
    const bodyVolume = (radius: number) => cue.kind === 'bump'
      ? sizeVolume(radius) / sizeVolume((cue.a.radius + cue.b.radius) / 2) : 1;
    function accent(selection: Selection, kind: Bank, volume: number, delay: number) {
      const answering = selection === reply;
      const buffer = signature(selection, kind, answering ? otherDetail : detail);
      if (!buffer) return;
      const size = bodyVolume(answering && partner ? partner.radius : actor.radius);
      // Let the metal strike come through before the engine revs.
      const rev = hardware && selection.family === 'biker' && kind !== 'spark';
      voice(buffer, { offset: 0, duration: buffer.duration }, volume * size, rev ? 0.039 : delay, kind === 'spark');
    }

    // Leave the meow up front on normal clicks. A bark, groan or pirate
    // call takes its place, with a little of the gesture left underneath.
    const vocal = !impact && hasVocal(voices[family]);
    const foreground = impact && (voices[family] || voices[other]);
    if (bank) voice(bank, pick(cue.kind, lead), vocal ? 0.24 : foreground ? 0.48 : 1);
    accent(lead, cue.kind, vocal ? 1 : impact ? 0.8 : 0.48, 0.005);
    if (spark) {
      const hot = reply && partner && partner.heat > actor.heat ? reply : lead;
      const volume = bodyVolume(hot === reply && partner ? partner.radius : actor.radius);
      voice(spark, pick('spark', hot), mix.spark * volume, 0.016, true);
      accent(hot, 'spark', mix.spark * 0.42, 0.02);
    }
    if (reply) accent(reply, 'bump', 0.8, 0.026);
    if (hardware && metal && bike) {
      voice(hardware, metal, metal.volume * bodyVolume(bike.radius), 0.002);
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
