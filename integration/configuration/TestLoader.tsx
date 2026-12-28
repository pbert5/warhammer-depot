import './test-loader.css';
import { testChoices } from './schema';

export type TestLoaderVariant = (typeof testChoices.testLoader)[number];

export const loaderLabels: Record<TestLoaderVariant, string> = {
  default: 'Classic spinner',
  chase: 'Seven-square chase',
  kiwi: 'Walking kiwi',
  face: 'Blinking face',
  balance: 'Rolling ball',
  cubes: 'Isometric cubes',
  prism: 'Nested prism',
  stack: 'Stacking boxes',
  portrait: 'Traced portrait',
  slide: 'Sliding squares'
};

const attrs = { viewBox: '0 0 48 32', focusable: 'false' } as const;

function Artwork({ variant }: { variant: TestLoaderVariant }) {
  switch (variant) {
    case 'chase':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <rect className="test-loader__square" x="4" y="4" width="7" height="7" />
          <rect className="test-loader__square" x="20.5" y="4" width="7" height="7" />
          <rect className="test-loader__square" x="37" y="4" width="7" height="7" />
          <rect className="test-loader__square" x="37" y="20.5" width="7" height="7" />
          <rect className="test-loader__square" x="20.5" y="20.5" width="7" height="7" />
          <rect className="test-loader__square" x="4" y="20.5" width="7" height="7" />
          <rect className="test-loader__square" x="20.5" y="12.25" width="7" height="7" />
        </svg>
      );
    case 'kiwi':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <path className="test-loader__stroke" d="M12 22c1-9 7-14 15-11 4 1 6 4 7 8l6-4" />
          <path
            className="test-loader__stroke test-loader__kiwi-feet"
            d="M19 27v3m7-3v3m-9 0h5m0 0h7"
          />
          <circle cx="29" cy="14" r="1.4" fill="currentColor" />
          <path className="test-loader__kiwi-feather" d="M18 12c-2-4-1-7 2-9m2 8c0-4 2-6 5-7" />
        </svg>
      );
    case 'face':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <path
            className="test-loader__stroke test-loader__face-outline"
            d="M8 16c0-8 7-12 16-12s16 4 16 12-7 12-16 12S8 24 8 16Z"
          />
          <path className="test-loader__stroke test-loader__face-eyes" d="M15 14v3m18-3v3" />
          <path className="test-loader__stroke" d="M18 22c3 2 9 2 12 0" />
        </svg>
      );
    case 'balance':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <path className="test-loader__balance-bar" d="M8 22h32" />
          <path className="test-loader__stroke" d="M24 22v5m-7 1h14" />
          <circle className="test-loader__balance-ball" cx="14" cy="17" r="4" />
        </svg>
      );
    case 'cubes':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <path className="test-loader__cube test-loader__cube--back" d="m24 4 9 5-9 5-9-5 9-5Z" />
          <path className="test-loader__cube test-loader__cube--left" d="m15 9 9 5v11l-9-5V9Z" />
          <path className="test-loader__cube test-loader__cube--right" d="m33 9-9 5v11l9-5V9Z" />
          <path
            className="test-loader__cube"
            d="m12 17 9 5-9 5-9-5 9-5Zm0 5 9-5v8l-9 5v-8Zm0 0-9-5v8l9 5v-8Z"
          />
        </svg>
      );
    case 'prism':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <path className="test-loader__prism test-loader__prism--outer" d="M24 3 44 28H4L24 3Z" />
          <path className="test-loader__prism" d="m24 9 14 15H10L24 9Z" />
          <path className="test-loader__prism test-loader__prism--inner" d="m24 15 8 9H16l8-9Z" />
        </svg>
      );
    case 'stack':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <rect className="test-loader__box" x="7" y="20" width="12" height="8" rx="1" />
          <rect className="test-loader__box" x="18" y="12" width="12" height="8" rx="1" />
          <rect className="test-loader__box" x="29" y="20" width="12" height="8" rx="1" />
          <path className="test-loader__stroke" d="M18 12h12M24 12v-5" />
        </svg>
      );
    case 'portrait':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <path className="test-loader__portrait-frame" d="M7 5h34v22H7z" />
          <path
            className="test-loader__stroke test-loader__portrait-line"
            d="M18 27c1-5 3-8 6-8s5 3 6 8m-9-13c0-4 2-6 4-6s4 2 4 6-2 6-4 6-4-2-4-6Z"
          />
          <path className="test-loader__portrait-trace" d="M12 9h4m16 0h4M12 23h3m18 0h3" />
        </svg>
      );
    case 'slide':
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          {[7, 15.5, 24, 32.5, 41].map((x, index) => (
            <rect
              key={x}
              className="test-loader__slide"
              x={x - 3}
              y="12"
              width="6"
              height="6"
              rx="1"
            />
          ))}
        </svg>
      );
    default:
      return (
        <svg {...attrs} className="test-loader__art" aria-hidden="true">
          <circle className="test-loader__spinner" cx="24" cy="16" r="10" />
        </svg>
      );
  }
}

export function TestLoader({
  variant = 'default',
  className = 'size-8'
}: {
  variant?: TestLoaderVariant;
  className?: string;
}) {
  return (
    <span
      className={`test-loader test-loader--${variant}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      role="presentation"
    >
      <Artwork variant={variant} />
    </span>
  );
}
