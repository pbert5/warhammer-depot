import type { ReactNode } from 'react';
import { AssignedSymbols } from '@/unit-art/model-glyph';
import { useConfiguration } from './Provider';

export function NavigationSymbol({
  label,
  size,
  children
}: {
  label: string;
  size: number;
  children: ReactNode;
}) {
  const { values } = useConfiguration();
  const symbol = values['action:' + label.toLowerCase()];
  return symbol ? (
    <AssignedSymbols
      value={symbol.includes('|') ? (symbol.split('|') as [string, string]) : symbol}
      size={size}
    />
  ) : (
    children
  );
}
