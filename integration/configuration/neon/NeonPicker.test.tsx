import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { NeonPicker } from './NeonPicker';
import type { NeonValues } from './neon-catalogue';

vi.mock('./neon-catalogue', async (importOriginal) => ({
  ...await importOriginal<typeof import('./neon-catalogue')>(),
  neonArt: [
    ...Array.from({ length: 45 }, (_, index) => ({
      id: `cat-${index}--short`,
      name: `Cat ${String(index).padStart(2, '0')}`,
      character: `Cat ${index}`,
      group: 'cat',
      path: `/neon-art/cat-${index}.png`,
      width: 51,
      height: 20,
      animated: false
    })),
    {
      id: 'lime--gif',
      name: 'Neon Cat · Transparent animation',
      character: 'Neon Cat',
      group: 'cat',
      path: '/neon-art/lime.gif',
      width: 52,
      height: 21,
      animated: true,
      featured: true
    },
    {
      id: 'lime--short',
      name: 'Neon Cat · Short trail',
      character: 'Neon Cat',
      group: 'cat',
      path: '/neon-art/lime.png',
      width: 51,
      height: 20,
      animated: false
    },
    {
      id: 'balloon-a--gifbg',
      name: 'Balloon A · Animation with background',
      character: 'Balloon A',
      group: 'balloon',
      path: '/neon-art/balloon-a-bg.gif',
      width: 83,
      height: 83,
      animated: true
    },
    {
      id: 'balloon-a',
      name: 'Balloon A',
      character: 'Balloon A',
      group: 'balloon',
      path: '/neon-art/balloon-a.png',
      width: 32,
      height: 37,
      animated: false
    }
  ],
  neonModels: [
    { id: 'glb-og', name: 'Nyan Cat', path: '/neon-models/glb/og.glb', format: 'glb' }
  ],
  neonFonts: [
    { id: 'barlow', name: 'Barlow', family: 'Barlow', cssFamily: 'Barlow, sans-serif' },
    { id: 'rampart', name: 'Rampart One', family: 'Rampart One', cssFamily: '"Rampart One", sans-serif' }
  ],
  neonTracks: [
    { id: 'nyancat', name: 'Nyan Cat', path: '/music/nyancat.mp3' },
    { id: 'momocat', name: 'Nyan Cat Momo 10th', path: '/music/momocat.mp3' }
  ],
  neonArtPreview: (asset: { path: string }) =>
    asset.path.replace('/neon-art/', '/neon-art/previews/art/') + '.webp',
  neonPool: (values: Record<string, string>, key: string) => JSON.parse(values[key])
}));

function SceneDraft({ backdropOnly = false }: { backdropOnly?: boolean }) {
  const [values, setValues] = useState<NeonValues>({
    neonCat: 'lime--gif',
    neonBalloon: 'none',
    neonSky: 'none',
    neonBackground: 'none',
    neonBackgroundSpeed: '1',
    neonWinky: 'none',
    neonMisc: 'none',
    neonModel: 'none',
    neonTrack: 'none',
    neonCatPool: '["lime--gif"]',
    neonBalloonPool: '[]',
    neonSkyPool: '[]',
    neonBackgroundPool: '[]',
    neonWinkyPool: '[]',
    neonMiscPool: '[]',
    neonModelPool: '[]',
    neonFontPool: '[]',
    neonLaunchInterval: '8',
    neonRoamerCount: '3',
    neonScrollPercent: '50',
    neonYeetDamping: '100',
    neonSoup: '0',
    neonBorders: 'none',
    neonHitImmunity: 'false',
    neonLimitBoost: 'false',
    neonBorderSeconds: '0',
    neonBannerChance: '20',
    neonCatSize: '120',
    neonCatSizeSD: '28',
    neonLaunchChance: '100',
    neonLaunchJitter: '0',
    neonLaunchBatch: '2',
    neonLaunchLimit: '6',
    neonPropLimit: '1',
    neonBackgroundShuffle: 'false',
    neonSkyShuffle: 'false',
    neonFontShuffle: 'false',
    neonMusic: 'off',
    neonIntensity: 'max'
  });
  return <NeonPicker backdropOnly={backdropOnly} values={values} onChange={(key, value) =>
    setValues((current) => ({ ...current, [key]: value }))
  } />;
}

it.each([false, true])('changes background drift speed with backdropOnly=%s', (backdropOnly) => {
  render(<SceneDraft backdropOnly={backdropOnly} />);
  const choices = within(screen.getByRole('group', { name: 'Background drift speed' }));
  const normal = choices.getByRole('button', { name: '1×' });
  const slow = choices.getByRole('button', { name: '0.5×' });
  expect(normal).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(slow);
  expect(slow).toHaveAttribute('aria-pressed', 'true');
  expect(normal).toHaveAttribute('aria-pressed', 'false');
});

it('keeps layer choices while browsing, searching and clearing other layers', () => {
  render(<SceneDraft />);
  const cat = screen.getByRole('button', { name: 'Flying cat' });
  fireEvent.click(cat);
  const picker = screen.getByRole('dialog', { name: 'Choose flying cat' });
  const cards = within(picker);
  const search = cards.getByRole('searchbox', { name: 'Search flying cat' });
  expect(search).toHaveFocus();
  const neonCat = cards.getByRole('button', { name: 'Neon Cat · Transparent animation' });
  expect(neonCat).toHaveAttribute('aria-pressed', 'true');
  expect(neonCat.querySelector('img')).toHaveAttribute('src', '/neon-art/previews/art/lime.gif.webp');
  expect(picker.querySelectorAll('[data-neon-asset-id] img')).toHaveLength(24);
  expect(cards.queryByRole('button', { name: 'Cat 44' })).toBeNull();

  fireEvent.click(cards.getByRole('button', { name: 'Next' }));
  expect(cards.getByRole('button', { name: 'Cat 44' })).toBeInTheDocument();
  fireEvent.change(search, {
    target: { value: '44 PNG' }
  });
  expect(picker.querySelectorAll('[data-neon-asset-id] img')).toHaveLength(1);
  fireEvent.click(cards.getByRole('button', { name: 'Cat 44' }));
  expect(cards.getByRole('button', { name: 'Cat 44' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(cards.getByRole('button', { name: 'Done' }));
  expect(picker).not.toBeInTheDocument();
  expect(cat).toHaveAccessibleDescription('2 enabled');
  expect(cat).toHaveFocus();

  fireEvent.click(cat);
  const enabledCats = within(screen.getByRole('dialog', { name: 'Choose flying cat' }));
  fireEvent.click(enabledCats.getByRole('checkbox', { name: 'Show enabled only' }));
  expect(enabledCats.getByRole('button', { name: 'Cat 44' })).toHaveAttribute('aria-pressed', 'true');
  expect(enabledCats.getByRole('button', { name: 'Neon Cat · Transparent animation' }))
    .toHaveAttribute('aria-pressed', 'true');
  expect(enabledCats.queryByRole('button', { name: 'Cat 01' })).toBeNull();
  fireEvent.click(enabledCats.getByRole('button', { name: 'Back' }));

  const balloon = screen.getByRole('button', { name: 'Balloon' });
  fireEvent.click(balloon);
  fireEvent.click(screen.getByRole('button', { name: 'Balloon A' }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(balloon).toHaveAccessibleDescription('Balloon A');
  fireEvent.click(balloon);
  fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(balloon).toHaveAccessibleDescription('None');
  expect(cat).toHaveAccessibleDescription('2 enabled');
  fireEvent.click(screen.getByRole('button', { name: 'Remove Cat 44' }));
  expect(cat).toHaveAccessibleDescription('Neon Cat · Transparent animation');
  expect(cat).toHaveFocus();
});

it('discards uncommitted choices and restores focus on Escape from a filled search', () => {
  const closeEffects = vi.fn();
  render(
    <dialog open aria-label="Nyan effects" onCancel={closeEffects}>
      <SceneDraft />
    </dialog>
  );
  const balloon = screen.getByRole('button', { name: 'Balloon' });
  fireEvent.click(balloon);
  const picker = screen.getByRole('dialog', { name: 'Choose balloon' });
  const search = within(picker).getByRole('searchbox', { name: 'Search balloon' });
  fireEvent.change(search, { target: { value: 'balloon' } });
  fireEvent.click(within(picker).getByRole('button', { name: 'Balloon A' }));
  fireEvent.keyDown(search, { key: 'Escape' });
  expect(closeEffects).not.toHaveBeenCalled();
  expect(picker).not.toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Nyan effects' })).toHaveAttribute('open');
  expect(balloon).toHaveAccessibleDescription('None');
  expect(balloon).toHaveFocus();
});

it('shows model thumbnails and lets users search tracks and change playback', () => {
  render(<SceneDraft />);
  fireEvent.click(screen.getByRole('button', { name: '3D model' }));
  const model = screen.getByRole('button', { name: 'Nyan Cat' });
  expect(model.querySelector('img')).toHaveAttribute('src', '/neon-art/previews/models/glb/og.glb.webp');
  fireEvent.click(model);
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));

  const soundtrack = screen.getByRole('button', { name: 'Soundtrack' });
  fireEvent.click(soundtrack);
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search soundtrack' }), {
    target: { value: 'momo' }
  });
  const tracks = within(screen.getByRole('dialog', { name: 'Choose soundtrack' }));
  expect(tracks.queryByRole('button', { name: 'Nyan Cat' })).toBeNull();
  fireEvent.click(tracks.getByRole('button', { name: 'Nyan Cat Momo 10th' }));
  expect(soundtrack).toHaveAccessibleDescription('Nyan Cat Momo 10th');
  const playback = within(screen.getByRole('group', { name: 'Music playback' }));
  const always = playback.getByRole('button', { name: 'Always' });
  fireEvent.click(always);
  expect(always).toHaveAttribute('aria-pressed', 'true');
});

it('previews fonts and exposes exact launch values and reload options', () => {
  render(<SceneDraft />);
  const fonts = screen.getByRole('button', { name: 'Fonts' });
  fireEvent.click(fonts);
  const picker = within(screen.getByRole('dialog', { name: 'Choose fonts' }));
  const rampart = picker.getByRole('button', { name: 'Rampart One' });
  expect(within(rampart).getByText('Aa Nyan')).toHaveStyle({ fontFamily: '"Rampart One", sans-serif' });
  fireEvent.click(rampart);
  fireEvent.click(picker.getByRole('button', { name: 'Done' }));
  expect(fonts).toHaveAccessibleDescription('Rampart One');

  const interval = screen.getByRole('slider', { name: 'Cat launch interval' });
  expect(interval).toHaveAttribute('aria-valuetext', '8 seconds');
  fireEvent.change(interval, { target: { value: '0' } });
  expect(interval).toHaveAttribute('aria-valuetext', 'Off');

  const jitter = screen.getByRole('slider', { name: 'Cat launch jitter' });
  fireEvent.change(jitter, { target: { value: '45' } });
  expect(jitter).toHaveAttribute('aria-valuetext', '45 percent');

  const shuffle = screen.getByRole('checkbox', { name: 'Shuffle backgrounds on reload' });
  fireEvent.click(shuffle);
  expect(shuffle).toBeChecked();
});

it('exposes banner chance and roamer size controls with accessible values', () => {
  render(<SceneDraft />);
  for (const title of ['Flying cats', 'Scheduled launches', 'Floating props', 'Backdrop & fonts', 'Sound']) {
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  }
  const soup = screen.getByRole('slider', { name: 'Soup' });
  expect(soup).toHaveAttribute('aria-valuetext', '0 percent');
  expect(soup).toHaveAccessibleDescription(/coast longer/);
  fireEvent.change(soup, { target: { value: '65' } });
  expect(soup).toHaveAttribute('aria-valuetext', '65 percent');
  const limit = screen.getByRole('checkbox', { name: 'Limit boosts from bigger cats' });
  expect(limit).not.toBeChecked();
  fireEvent.click(limit);
  expect(limit).toBeChecked();
  const damping = screen.getByRole('slider', { name: 'Yeet damping' });
  expect(damping).toHaveAttribute('aria-valuetext', '100 percent');
  expect(damping).toHaveAccessibleDescription(/keep their speed/);
  for (const [position, percent] of [
    ['1', '0.001'], ['99', '0.099'], ['100', '0.1'], ['101', '0.11'],
    ['190', '1'], ['191', '1.1'], ['280', '10'], ['281', '11'], ['370', '100']
  ]) {
    fireEvent.change(damping, { target: { value: position } });
    expect(damping).toHaveAttribute('aria-valuetext', percent + ' percent');
    expect(damping.parentElement?.querySelector('output')).toHaveTextContent(percent + '%');
  }
  fireEvent.change(damping, { target: { value: '0' } });
  expect(damping).toHaveAttribute('aria-valuetext', '0 percent');
  const borders = within(screen.getByRole('group', { name: 'Screen borders' }));
  expect(borders.getByRole('button', { name: 'No borders' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(borders.getByRole('button', { name: 'Hard borders' }));
  const timer = screen.getByRole('slider', { name: 'Release borders after' });
  expect(timer).toHaveAttribute('aria-valuetext', 'Off');
  fireEvent.change(timer, { target: { value: '12' } });
  fireEvent.click(borders.getByRole('button', { name: 'Hot potato' }));
  expect(screen.getByText(/Matching cats merge on impact/)).toHaveTextContent(/while you drag one.*both are cool, they get dizzy/);
  expect(timer).toHaveValue('12');
  const immunity = screen.getByRole('checkbox', { name: 'Collision immunity during throws' });
  expect(immunity).not.toBeChecked();
  fireEvent.click(immunity);
  expect(immunity).toBeChecked();
  fireEvent.click(borders.getByRole('button', { name: 'No borders' }));
  expect(timer).not.toBeInTheDocument();
  expect(damping).toHaveValue('0');
  fireEvent.click(borders.getByRole('button', { name: 'Hard borders' }));
  expect(screen.getByRole('slider', { name: 'Release borders after' })).toHaveValue('12');
  const scroll = screen.getByRole('slider', { name: 'Follow page scroll' });
  expect(scroll).toHaveValue('50');
  expect(scroll).toHaveAccessibleDescription(/100% follows the page/);
  for (const value of ['0', '100', '200']) {
    fireEvent.change(scroll, { target: { value } });
    expect(scroll).toHaveAttribute('aria-valuetext', value + ' percent');
  }
  const bannerChance = screen.getByRole('slider', { name: 'Banner chance' });
  expect(bannerChance).toHaveAttribute('aria-valuetext', '20 percent');
  fireEvent.change(bannerChance, { target: { value: '45' } });
  expect(bannerChance).toHaveValue('45');

  const count = screen.getByRole('slider', { name: 'Roamers on screen' });
  const size = screen.getByRole('slider', { name: 'Average cat size' });
  const deviation = screen.getByRole('slider', { name: 'Size standard deviation (SD)' });
  expect(count).toHaveValue('3');
  expect(size).toHaveValue('120');
  expect(deviation).toHaveValue('28');
});

it('shows background variants on request without clearing the search or selected assets', () => {
  render(<SceneDraft />);
  const open = screen.getByRole('button', { name: 'Balloon' });
  fireEvent.click(open);
  const search = screen.getByRole('searchbox');
  const toggle = screen.getByRole('checkbox', { name: 'Show backgrounds' });
  const variant = { name: 'Balloon A · Animation with background' };
  fireEvent.change(search, { target: { value: 'balloon background' } });
  expect(toggle).not.toBeChecked();
  expect(screen.queryByRole('button', variant)).toBeNull();
  fireEvent.click(toggle);
  expect(search).toHaveValue('balloon background');
  fireEvent.click(screen.getByRole('button', variant));
  fireEvent.click(toggle);
  expect(screen.getByRole('button', variant)).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(open).toHaveAccessibleDescription(variant.name);
  fireEvent.click(open);
  const reopened = screen.getByRole('checkbox', { name: 'Show backgrounds' });
  expect(reopened).not.toBeChecked();
  expect(screen.getByRole('button', variant)).toHaveAttribute('aria-pressed', 'true');
});

it('sets the floating prop limit from zero through ten', () => {
  render(<SceneDraft />);
  const limit = screen.getByRole('slider', { name: 'Max floating props' });
  expect(limit).toHaveAttribute('min', '0');
  expect(limit).toHaveAttribute('max', '10');
  expect(limit).toHaveAttribute('step', '1');

  for (const value of ['10', '0']) {
    fireEvent.change(limit, { target: { value } });
    expect(limit).toHaveAttribute('aria-valuetext', value);
  }
});

it('groups costumes under one sprite and keeps animation and still selections independent', () => {
  render(<SceneDraft />);
  fireEvent.click(screen.getByRole('button', { name: 'Flying cat' }));
  const cards = within(screen.getByRole('dialog', { name: 'Choose flying cat' }));
  const still = { name: 'Neon Cat · Short trail' };
  expect(cards.queryByRole('button', still)).toBeNull();
  fireEvent.click(cards.getByRole('button', { name: /^Show 2 versions of Neon Cat/ }));
  fireEvent.click(cards.getByRole('button', still));
  expect(cards.getByRole('button', still)).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(cards.getByRole('button', { name: 'Show all sprites' }));
  expect(cards.getByText('2 versions · 2 on')).toBeVisible();
  fireEvent.change(cards.getByRole('searchbox'), { target: { value: 'Neon Cat' } });
  expect(cards.getByRole('button', still)).toHaveAttribute('aria-pressed', 'true');
  expect(cards.getByRole('button', { name: /Transparent animation/ })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(cards.getByRole('button', { name: 'Done' }));
  expect(screen.getByRole('button', { name: 'Flying cat' })).toHaveAccessibleDescription('2 enabled');
});
