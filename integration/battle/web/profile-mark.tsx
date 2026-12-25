import { weaponClass } from '@/weapon-icons/weapon-class';

const blades = weaponClass('', 'melee', []).path;

/** The enclosing stat or key supplies the game-specific label and explanation. */
export function ProfileMark({ kind, size = 18 }: { kind: 'ranged' | 'melee'; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      data-profile-mark={kind}
      className="inline-block shrink-0 align-middle"
      width={size}
      height={size}
      viewBox="0 0 32 32"
    >
      {kind === 'melee' ? (
        <path fill="currentColor" fillRule="evenodd" d={blades} />
      ) : (
        <path
          d="M9 9 16 3l7 6M16 3v26"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
