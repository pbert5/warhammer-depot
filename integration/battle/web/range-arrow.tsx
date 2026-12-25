import { useSettingsContext } from '@/contexts/settings/context';
import type { AttackRow } from './attacks';

type ArrowProps = Pick<AttackRow, 'range' | 'blast' | 'torrent' | 'rapidFire'>;

const FULL_BAR_INCHES = 12;
const HALF_BAR_INCHES = FULL_BAR_INCHES / 2;
const MAX_BAR_RANGE = 96;
const BAR_SPACING = 5;
const ARROWHEAD_BOTTOM = 6;
const EFFECTS_TOP = 20;
const MAX_RAPID_FIRE_BRANCHES = 4;
const RAPID_FIRE_SPACING = 7;

export function rapidFireBranches(bonus: string) {
  const count = /^\d+$/.test(bonus) ? Number(bonus) : 0;
  return count <= MAX_RAPID_FIRE_BRANCHES ? count : 0;
}

export function RangeArrow({
  range,
  blast,
  torrent,
  rapidFire,
  preview,
  iconOnly = false
}: ArrowProps & { preview?: 'bars' | 'inches'; iconOnly?: boolean }) {
  const { settings } = useSettingsContext();
  const numericRange = range.match(/^(\d+(?:\.\d+)?)\s*["″]?$/)?.[1];
  const inches = Number(numericRange);
  const showBars =
    (preview ?? settings.weaponRange) !== 'inches' &&
    inches > 0 &&
    inches <= MAX_BAR_RANGE &&
    inches % HALF_BAR_INCHES === 0;
  const barCount = showBars ? Math.ceil(inches / FULL_BAR_INCHES) : 0;
  const hasHalfBar = showBars && inches % FULL_BAR_INCHES !== 0;
  // Leave a gap below the arrowhead and keep the effects clear of the last bar.
  const barExtraHeight = showBars ? 2 + Math.max(0, barCount - 2) * BAR_SPACING : 0;
  const barGroupHeight = (barCount - 1) * BAR_SPACING;
  const firstBarY = (ARROWHEAD_BOTTOM + EFFECTS_TOP + barExtraHeight - barGroupHeight) / 2;
  const rapidFireCount = rapidFireBranches(rapidFire);
  const rapidFireTop = EFFECTS_TOP + (torrent && rapidFireCount ? 12 : 0);
  const rapidFireExtraHeight = Math.max(0, Math.ceil(rapidFireCount / 2) - 1) * RAPID_FIRE_SPACING;
  const tailY = rapidFireTop + 9 + rapidFireExtraHeight;
  const extraHeight = barExtraHeight + tailY - 29;
  const label = [
    numericRange ? `${numericRange} inches` : range,
    blast && 'Blast',
    torrent && 'Torrent',
    rapidFire && `Rapid Fire ${rapidFire}`
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <span
      className="weapon-range"
      aria-hidden={iconOnly || undefined}
      role={iconOnly ? undefined : 'img'}
      aria-label={iconOnly ? undefined : label}
      title={iconOnly ? undefined : label}
    >
      {/* Keep the directional mark visible when the inches preference or an unusual
          numeric value disables the 40K bar treatment. */}
      {(iconOnly || numericRange || showBars || blast || torrent || rapidFireCount > 0) && (
        <svg
          width="24"
          height={34 + extraHeight}
          viewBox={`0 0 24 ${36 + extraHeight}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={`M6 ${ARROWHEAD_BOTTOM} 12 1.5l6 ${ARROWHEAD_BOTTOM - 1.5}`} />
          <path d={`M12 1.5V${29 + extraHeight}`} />
          {showBars && (
            <g className="range-bars" strokeWidth="2.8">
              {Array.from({ length: barCount }, (_, i) => {
                const y = firstBarY + i * BAR_SPACING;
                const half = hasHalfBar && i === barCount - 1;
                return <path key={i} d={half ? `M12 ${y}h8` : `M4 ${y}h16`} />;
              })}
            </g>
          )}
          <g transform={barExtraHeight ? `translate(0 ${barExtraHeight})` : undefined}>
            <g className="range-effects">
              {torrent && <path d={`M7 ${EFFECTS_TOP}h10l-5 9z`} fill="currentColor" />}
              {Array.from({ length: rapidFireCount }, (_, index) => {
                const right = index % 2 === 0;
                const x = right ? 22 : 2;
                const y = rapidFireTop + Math.floor(index / 2) * RAPID_FIRE_SPACING;
                return <path key={index} d={`M12 ${y + 9} ${x} ${y}m0 4v-4h${right ? -4 : 4}`} />;
              })}
            </g>
            {blast ? <circle cx="12" cy={tailY + 3} r="3" /> : <path d={`M12 ${tailY}v5`} />}
          </g>
        </svg>
      )}
      {!iconOnly && !showBars && (numericRange ? `${numericRange}″` : range)}
      {!iconOnly && rapidFire && !rapidFireCount && <b>+{rapidFire}</b>}
    </span>
  );
}
