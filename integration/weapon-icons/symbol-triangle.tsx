import type { ReactNode } from 'react';

export function SymbolTriangle({ symbol, topSymbol, leaderRole, size, weapon = false }: {
  symbol: ReactNode;
  topSymbol?: ReactNode;
  leaderRole?: string;
  size: number | string;
  weapon?: boolean;
}) {
  const groupSize = typeof size === 'number' ? size * 1.5 : `calc(${size} * 1.5)`;
  return (
    <span
      aria-hidden="true"
      data-unit-symbol={weapon ? undefined : 'group'}
      data-weapon-symbol={weapon ? 'group' : undefined}
      className={`relative inline-block shrink-0 align-middle${weapon ? ' weapon-symbol-group' : ''}`}
      style={{ width: groupSize, height: groupSize }}
    >
      <span className="absolute left-1/4 top-0 grid size-1/2 place-items-center" data-unit-symbol-leader={leaderRole}>
        {topSymbol ?? symbol}
      </span>
      <span className="absolute bottom-0 left-0 grid size-1/2 place-items-center">{symbol}</span>
      <span className="absolute bottom-0 right-0 grid size-1/2 place-items-center">{symbol}</span>
    </span>
  );
}
