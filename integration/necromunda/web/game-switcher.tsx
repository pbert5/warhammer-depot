import { ChevronDown, Gamepad2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useNavigate } from '@/lib/navigation';

const games = {
  '40k': { label: 'Warhammer 40,000', path: '/' },
  necromunda: { label: 'Necromunda', path: '/necromunda' },
  aos: { label: 'Age of Sigmar', path: '/age-of-sigmar' }
};

export const gameForPath = (path: string) =>
  path.startsWith('/necromunda') ? 'necromunda' : path.startsWith('/age-of-sigmar') ? 'aos' : '40k';

export default function GameSwitcher({ mobile = false }: { mobile?: boolean }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <label className={mobile ? 'mb-4 flex items-center justify-between gap-3' : 'mt-4 block'}>
      <span className={mobile ? 'type-section' : 'sr-only'}>Game system</span>
      <span className="relative flex min-w-0 items-center">
        <Gamepad2 size={16} className="pointer-events-none absolute left-2.5 text-accent" />
        <select
          aria-label="Game system"
          name="game-system"
          value={games[gameForPath(pathname)].path}
          onChange={(event) => navigate(event.target.value)}
          className="focus-ring-primary h-10 w-full min-w-0 cursor-pointer appearance-none rounded-sm border border-border-strong bg-surface-card pr-7 pl-8 text-xs font-bold text-foreground hover:border-border-accent"
        >
          {Object.values(games).map(({ label, path }) => (
            <option key={path} value={path}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-2 text-muted" />
      </span>
    </label>
  );
}
