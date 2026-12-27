import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { NeonPicker } from './NeonPicker';
import type { NeonValues } from './neon-catalogue';

vi.mock('./neon-catalogue', () => ({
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
  neonTracks: [
    { id: 'nyancat', name: 'Nyan Cat', path: '/music/nyancat.mp3' },
    { id: 'momocat', name: 'Nyan Cat Momo 10th', path: '/music/momocat.mp3' }
  ]
}));

function SceneDraft() {
  const [values, setValues] = useState<NeonValues>({
    neonCat: 'lime--gif',
    neonBalloon: 'none',
    neonSky: 'none',
    neonBackground: 'none',
    neonWinky: 'none',
    neonMisc: 'none',
    neonModel: 'none',
    neonTrack: 'none',
    neonMusic: 'off',
    neonIntensity: 'max'
  });
  return <NeonPicker values={values} onChange={(key, value) =>
    setValues((current) => ({ ...current, [key]: value }))
  } />;
}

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
  expect(picker).not.toBeInTheDocument();
  expect(cat).toHaveAccessibleDescription('Cat 44');
  expect(cat).toHaveFocus();

  const balloon = screen.getByRole('button', { name: 'Balloon' });
  fireEvent.click(balloon);
  fireEvent.click(screen.getByRole('button', { name: 'Balloon A' }));
  expect(balloon).toHaveAccessibleDescription('Balloon A');
  fireEvent.click(balloon);
  fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
  expect(balloon).toHaveAccessibleDescription('None');
  expect(cat).toHaveAccessibleDescription('Cat 44');
});

it('keeps the parent effects dialog open when Escape dismisses a picker', () => {
  const closeEffects = vi.fn();
  render(
    <dialog open aria-label="Nyan effects" onCancel={closeEffects}>
      <SceneDraft />
    </dialog>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Balloon' }));
  const picker = screen.getByRole('dialog', { name: 'Choose balloon' });
  fireEvent(picker, new Event('cancel', { bubbles: true, cancelable: true }));
  expect(closeEffects).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: 'Nyan effects' })).toHaveAttribute('open');
  expect(screen.getByRole('button', { name: 'Balloon' })).toHaveFocus();
});

it('shows model thumbnails and lets users search tracks and change playback', () => {
  render(<SceneDraft />);
  fireEvent.click(screen.getByRole('button', { name: '3D model' }));
  const model = screen.getByRole('button', { name: 'Nyan Cat' });
  expect(model.querySelector('img')).toHaveAttribute('src', '/neon-art/previews/models/glb/og.glb.webp');
  fireEvent.click(model);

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
