import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { OrkVolume } from './OrkVolume';

function RadioWithPanel() {
  const [level, onLevel] = useState(5);
  return (
    <>
      <OrkVolume level={level} onLevel={onLevel} />
      <OrkVolume level={level} onLevel={onLevel} panel />
    </>
  );
}

it('keeps the printed dial and both sound controls on the same 0–10 scale', () => {
  const { container } = render(<RadioWithPanel />);
  const [radio, panel] = screen.getAllByRole('slider', { name: 'Sound intensity' });
  const needle = container.querySelector('.ork-needle');
  expect(needle).toHaveAttribute('transform', 'rotate(0 60 63)');
  fireEvent.change(radio, { target: { value: '0' } });
  expect(panel).toHaveValue('0');
  expect(panel).toHaveAttribute('aria-valuetext', 'Silent');
  expect(needle).toHaveAttribute('transform', 'rotate(-60 60 63)');
  fireEvent.change(panel, { target: { value: '10' } });
  expect(radio).toHaveValue('10');
  expect(radio).toHaveAttribute('aria-valuetext', '10 · Max dakka');
  expect(needle).toHaveAttribute('transform', 'rotate(60 60 63)');
});
