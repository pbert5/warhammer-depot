import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InlineKeywordText } from './InlineKeywordText';

describe('InlineKeywordText', () => {
  it('turns supported weapon keywords into accessible definition buttons', () => {
    render(<InlineKeywordText html="Sustained Hits 1 and Lethal Hits apply here." />);
    expect(screen.getByRole('button', { name: 'Sustained Hits 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lethal Hits' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sustained Hits 1' }));
    expect(screen.getByRole('dialog', { name: 'Sustained Hits 1' })).toHaveTextContent(
      'Each critical hit scores 1 additional hit.'
    );
  });
});

it('preserves the printed value, markup, existing controls and unknown keywords', () => {
  const { container } = render(<InlineKeywordText html={'<p title="Lethal Hits"><b>[sustained hits one]</b>, [new rule], <a href="#blast">Blast</a> and blasting.</p>'} />);
  const keyword = screen.getByRole('button', { name: '[sustained hits one]' });
  expect(container.querySelector('b')).toContainElement(keyword);
  expect(container.querySelector('p')).toHaveAttribute('title', 'Lethal Hits');
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByRole('link')).toHaveTextContent('Blast');
  fireEvent.click(keyword);
  fireEvent.click(screen.getByText('Each critical hit scores 1 additional hit.'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(keyword).toHaveFocus();
});

it('links a bracketed rule printed across separate catalogue spans', () => {
  render(<InlineKeywordText html={'<span class="kwb">[LETHAL</span> <span class="tt kwbu">HITS]</span>'} />);
  fireEvent.click(screen.getByRole('button', { name: '[LETHAL HITS]' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('you may take an automatic wound');
});
