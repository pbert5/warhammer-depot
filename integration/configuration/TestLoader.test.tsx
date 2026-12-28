import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { testChoices } from './schema';
import { loaderLabels, TestLoader, type TestLoaderVariant } from './TestLoader';

const variants = testChoices.testLoader satisfies readonly TestLoaderVariant[];

it('renders every loader motif as an aria-hidden current-color artwork', () => {
  const { container } = render(
    <>
      {variants.map((variant) => (
        <TestLoader key={variant} variant={variant} />
      ))}
    </>
  );
  expect(container.querySelectorAll('.test-loader')).toHaveLength(variants.length);
  variants.forEach((variant) => {
    const loader = container.querySelector(`.test-loader--${variant}`);
    expect(loader).toHaveAttribute('aria-hidden', 'true');
    expect(loader?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

it('keeps caller sizing and class names on the presentational wrapper', () => {
  const { container } = render(<TestLoader variant="prism" className="h-8 w-8 text-cyan-300" />);
  expect(container.firstElementChild).toHaveClass(
    'test-loader',
    'test-loader--prism',
    'h-8',
    'w-8',
    'text-cyan-300'
  );
});

it('uses the compact default size while inheriting the caller color', () => {
  const { container } = render(<TestLoader />);
  expect(container.firstElementChild).toHaveClass('size-8');
  expect(container.firstElementChild).not.toHaveAttribute('style');
});

it('provides a human label for each selectable variant', () => {
  expect(Object.keys(loaderLabels)).toEqual(variants);
  expect(new Set(Object.values(loaderLabels)).size).toBe(variants.length);
});
