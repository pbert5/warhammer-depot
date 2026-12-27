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
  neonModels: [],
  neonTracks: []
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
  const cat = screen.getByRole('combobox', { name: 'Flying cat asset' });
  expect(cat).toHaveValue('lime--gif');
  expect(within(cat).queryByRole('option', { name: 'Cat 44' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(within(cat).getByRole('option', { name: 'Cat 44' })).toBeInTheDocument();
  expect(cat).toHaveValue('lime--gif');

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search flying cat' }), {
    target: { value: '44 PNG' }
  });
  expect(within(cat).getAllByRole('option')).toHaveLength(3);
  fireEvent.change(cat, { target: { value: 'cat-44--short' } });
  fireEvent.click(screen.getByRole('button', { name: 'Balloon' }));
  const balloon = screen.getByRole('combobox', { name: 'Balloon asset' });
  fireEvent.change(balloon, { target: { value: 'balloon-a' } });
  expect(balloon).toHaveValue('balloon-a');
  fireEvent.change(balloon, { target: { value: 'none' } });
  const flyingCatLayer = screen.getByRole('button', { name: 'Flying cat' });
  expect(flyingCatLayer).toHaveAccessibleDescription('Cat 44');
  fireEvent.click(flyingCatLayer);
  expect(screen.getByRole('combobox', { name: 'Flying cat asset' })).toHaveValue('cat-44--short');
});

it('shows a still until the user chooses to preview the animation', () => {
  render(<SceneDraft />);
  expect(screen.getByRole('img')).toHaveAttribute('src', '/neon-art/lime.png');
  fireEvent.click(screen.getByRole('button', { name: 'Preview animation' }));
  expect(screen.getByRole('img')).toHaveAttribute('src', '/neon-art/lime.gif');
  fireEvent.click(screen.getByRole('button', { name: 'Stop animation' }));
  expect(screen.getByRole('img')).toHaveAttribute('src', '/neon-art/lime.png');
});
