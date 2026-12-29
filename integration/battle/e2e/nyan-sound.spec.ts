import { expect, test, type Page } from './fixtures';
import { readFileSync } from 'node:fs';
import { flightClips } from '../src/configuration/neon/flight-clips';

type SoundWindow = Window & {
  playedCues?: string[];
  wallTakes?: number[];
  petGains?: number[];
  activeFlightSounds?: number;
  signatureIds?: Array<{ kind: string; id: number }>;
};

test('Extreme Nyan keeps 180 distinct cuts in at most 2.15 MB of PCM banks', () => {
  const recordings = new Set<string>();
  let bytes = 0;
  for (const [name, times] of Object.entries(flightClips)) {
    const wav = readFileSync(new URL(`../src/configuration/neon/flight-effects/${name}.wav`, import.meta.url));
    bytes += wav.length;
    expect(times).toHaveLength(21);
    expect(times[0]).toBe(0);
    expect(wav.toString('ascii', 36, 40)).toBe('data');
    expect(wav.readUInt16LE(22)).toBe(1);
    expect(wav.readUInt32LE(24)).toBe(24000);
    expect(wav.readUInt16LE(34)).toBe(16);
    expect(wav.length).toBe(44 + times.at(-1)! * 48);
    for (let i = 1; i < times.length; i++) {
      const pcm = wav.subarray(44 + times[i - 1] * 48, 44 + times[i] * 48);
      expect(pcm.some(value => value !== 0)).toBe(true);
      recordings.add(pcm.toString('base64'));
    }
  }
  expect(recordings.size).toBe(180);
  expect(bytes).toBeLessThanOrEqual(2_150_000);
});

async function openScene(page: Page, count: number, pool = ['aqua--gif', 'lime--gif']) {
  await page.route('**/api/profile-configuration', async route => {
    const response = await route.fetch();
    const personal = await response.json();
    await route.fulfill({ response, json: {
      ...personal, values: {
        ...personal.values, visualTheme: 'Nyan', neonExtreme: 'true', neonMusic: 'off',
        neonBorders: 'hot', neonYeetDamping: '0', neonRoamerCount: String(count), neonLaunchInterval: '0',
        neonPropLimit: '0', puppyCompanion: 'none', neonCatPool: JSON.stringify(pool),
        neonCatSize: '128', neonCatSizeSD: '0'
      }
    } });
  });
  await page.setViewportSize({ width: count === 1 ? 390 : 1280, height: 844 });
  await page.clock.install();
  await page.goto('/settings');
  const cats = page.locator('.neon-scene__wanderer');
  await expect(cats).toHaveCount(count);
  const cat = cats.first();
  await expect(cat).toBeVisible();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 180));
  // Launch both cats facing the same way so their hit targets line up on a sweep.
  await page.evaluate(() => {
    const random = Math.random;
    Math.random = () => 0.75;
    for (const actor of document.querySelectorAll('.neon-scene__wanderer')) {
      actor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    }
    Math.random = random;
  });

  // Observe the real audio graph without replacing playback or the decoded buffer.
  await page.evaluate(clips => {
    const played: string[] = [];
    (window as SoundWindow).playedCues = played;
    const walls: number[] = [];
    const petGains: number[] = [];
    (window as SoundWindow).petGains = petGains;
    // Each voice creates its gain just before it starts. Read the real node
    // without replacing the AudioParam or modifying its automation.
    let latestGain: GainNode | undefined;
    const createGain = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      latestGain = createGain.call(this);
      return latestGain;
    };
    const meter = window as SoundWindow;
    meter.activeFlightSounds = 0;
    const signatureIds: Array<{ kind: string; id: number }> = [];
    const signatures = new WeakMap<AudioBuffer, number>();
    let nextSignature = 1;
    let lastKind = '';
    (window as SoundWindow).wallTakes = walls;
    (window as SoundWindow).signatureIds = signatureIds;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      if (!this.buffer || this.context.state !== 'running' || !duration) return;
      meter.activeFlightSounds = (meter.activeFlightSounds ?? 0) + 1;
      this.addEventListener('ended', () => {
        meter.activeFlightSounds = (meter.activeFlightSounds ?? 1) - 1;
      }, { once: true });
      const ms = Math.round((offset ?? 0) * 1000);
      const length = Math.round(this.buffer.duration * 1000);
      const bank = Object.entries(clips).find(([, times]) =>
        times.at(-1) === length && times.slice(0, -1).includes(ms));
      if (bank) {
        lastKind = bank[0];
        played.push(bank[0]);
        if (bank[0] === 'pet' && latestGain) petGains.push(latestGain.gain.value);
        if (bank[0] === 'wall') walls.push(ms);
      } else if (length === 1120) {
        // Four motorcycle slots. The short wheel cut plays between impacts.
        if (ms === 0 && Math.round(duration * 1000) === 100) played.push('wheel');
        if ([280, 560, 840].includes(ms)) played.push('clank');
      } else if (length < 350) {
        let id = signatures.get(this.buffer);
        if (!id) {
          id = nextSignature++;
          signatures.set(this.buffer, id);
        }
        played.push('signature');
        signatureIds.push({ kind: lastKind || 'signature', id });
      }
    };
  }, flightClips);
  const sounds = () => page.evaluate(() => (window as SoundWindow).playedCues ?? []);

  await cat.press('Enter');
  await expect.poll(sounds).toEqual(expect.arrayContaining(['pet', 'signature']));
  await expect.poll(() => page.evaluate(() =>
    (window as SoundWindow).signatureIds?.filter(({ kind }) => kind === 'pet').length ?? 0
  )).toBe(1);
  const rect = (await cat.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect(cat).toHaveAttribute('data-dragging', 'true');
  return { cat, cats, sounds };
}

test('Extreme Nyan sounds one bump when a grabbed cat sweeps into another', async ({ page }) => {
  const { cats, sounds } = await openScene(page, 2);
  const target = (await cats.last().boundingBox())!;
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
  // Asset fetch and decode use real time. Don't jump past the 100 ms deadline
  // for an ambient cue while Chromium is still reading its first bank.
  await expect.poll(sounds).toContain('bump');
  await page.clock.runFor(120);
  await page.mouse.up();
  await expect.poll(async () => (await sounds()).filter(kind => kind !== 'signature').sort())
    .toEqual(['bump', 'drop', 'grab', 'pet']);
});

test('Extreme Nyan Biker ticks in flight and layers a rev and metal hit at the wall', async ({ page }) => {
  const { cat, sounds } = await openScene(page, 1, ['biker--gif']);
  // Throw down the long axis so there is room for multiple ticks before impact.
  await page.mouse.move(190, 100);
  await page.clock.runFor(112);
  await expect.poll(sounds).toContain('grab');
  expect(await sounds()).not.toContain('wheel');
  await page.mouse.move(190, 145);
  await page.mouse.move(190, 200);
  await page.mouse.up();
  await expect.poll(sounds).toContain('throw');
  await page.clock.runFor(80);
  await expect.poll(sounds).toContain('wheel');
  await page.clock.runFor(160);
  await expect.poll(async () => (await sounds()).filter(kind => kind === 'wheel').length).toBeGreaterThanOrEqual(2);
  expect(await sounds()).not.toContain('clank');
  // Pause at the rebound while the first wall cut decodes in real time.
  let y = (await cat.boundingBox())!.y;
  for (let frame = 0; frame < 60; frame++) {
    await page.clock.runFor(16);
    const next = (await cat.boundingBox())!.y;
    if (next < y) break;
    y = next;
  }
  await expect.poll(sounds).toEqual(expect.arrayContaining(['wall', 'clank']));
  await expect.poll(() => page.evaluate(() =>
    (window as SoundWindow).signatureIds?.some(({ kind }) => kind === 'wall')
  )).toBe(true);
});

test('Extreme Nyan plays a hot throw, rebounds and split, and respects mute', async ({ page }) => {
  const { cat, cats, sounds } = await openScene(page, 1);
  await page.mouse.move(100, 350);
  await page.clock.runFor(112);
  await page.mouse.move(145, 350);
  await page.mouse.move(200, 350);
  await page.mouse.up();
  await expect.poll(sounds).toContain('throw');
  // Stop at the first reflection and the split to allow each first-use
  // decode to finish before advancing the simulation any further.
  for (let frame = 0; frame < 35 && await cats.count() === 1; frame++) {
    await page.clock.runFor(16);
  }
  await expect(cats).toHaveCount(2);
  await expect.poll(sounds).toEqual(expect.arrayContaining(['grab', 'throw', 'wall', 'spark', 'split']));
  await expect.poll(() => page.evaluate(() => (window as SoundWindow).wallTakes?.length)).toBeGreaterThanOrEqual(2);
  const sequence = await page.evaluate(() => {
    const { signatureIds = [], wallTakes = [] } = window as SoundWindow;
    const ids = (kind: string) => signatureIds.filter(item => item.kind === kind).map(item => item.id);
    return {
      classes: new Set(signatureIds.map(({ kind }) => kind)).size,
      accents: new Set(signatureIds.map(({ id }) => id)).size,
      wallAccents: new Set(ids('wall')).size,
      sparkAccents: new Set(ids('spark')).size,
      wallStarts: wallTakes.length,
      wallCount: ids('wall').length,
      sparkCount: ids('spark').length,
      wallClips: new Set(wallTakes).size
    };
  });
  expect(sequence.classes).toBe(6);
  expect(sequence.accents).toBe(6);
  expect(sequence.wallAccents).toBe(1);
  expect(sequence.sparkAccents).toBe(1);
  expect(sequence.wallClips).toBe(1);
  expect(sequence.wallCount).toBe(sequence.wallStarts);
  expect(sequence.sparkCount).toBe(sequence.wallStarts);
  // The first cat is still the original actor, now at half the painted area.
  // Wait for the previous voices so crowd attenuation cannot explain the drop.
  await expect.poll(() => page.evaluate(() => (window as SoundWindow).activeFlightSounds)).toBe(0);
  await cat.press('Enter');
  const gainsAfterPet = () => page.evaluate(() => (window as SoundWindow).petGains ?? []);
  await expect.poll(gainsAfterPet).toHaveLength(2);
  const [before, after] = await gainsAfterPet();
  expect(before).toBeGreaterThan(0);
  expect(after).toBeLessThan(before * 0.94);
  const played = await sounds();
  expect(played.filter(kind => kind === 'pet')).toHaveLength(2);
  await page.getByRole('slider', { name: 'Sound intensity' }).press('Home');
  await page.clock.runFor(100);
  await cat.press('Enter');
  await page.clock.runFor(80);
  expect(await sounds()).toEqual(played);
});
