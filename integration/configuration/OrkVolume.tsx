import { Volume2, VolumeX } from 'lucide-react';

export interface OrkVolumeProps {
  level: number;
  onLevel: (level: number) => void;
}

// Each numbered step on the printed scale spans 12 degrees around the brass pivot.
function DakkaMeter({ level }: { level: number }) {
  return (
    <svg className="ork-dial" viewBox="0 0 120 68" aria-hidden="true">
      <path d="M10 34A58 58 0 0 1 110 34" fill="none" stroke="#282117" strokeWidth="2" />
      <path d="M94 16A58 58 0 0 1 110 34" fill="none" stroke="#c3371a" strokeWidth="5" />
      {Array.from({ length: 21 }, (_, index) => (
        <path
          key={index}
          d={index % 2 ? 'M60 6v4' : 'M60 6v8'}
          transform={`rotate(${index * 6 - 60} 60 63)`}
          stroke="#271e14"
          strokeWidth={index % 2 ? 1 : 2}
        />
      ))}
      <g fill="#281a0b" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="12">
        <text x="22" y="49">
          0
        </text>
        <text x="60" y="26">
          5
        </text>
        <text x="97" y="49" fill="#a5130b">
          10
        </text>
      </g>
      <path d="M39 38h42l-4 14H35z" fill="#302516" />
      <text x="58" y="49" fill="#fff5b5" fontSize="11" textAnchor="middle" fontWeight="900">
        DAKKA
      </text>
      <path
        className="ork-needle"
        transform={`rotate(${level * 12 - 60} 60 63)`}
        d="M58 64 60 5 62 64Z"
        fill="#e22a0e"
        stroke="#651708"
        strokeWidth="0.7"
      />
      <circle cx="60" cy="63" r="7" fill="#d89940" stroke="#241b11" strokeWidth="4" />
    </svg>
  );
}

export function OrkVolume({ level, onLevel, panel = false }: OrkVolumeProps & { panel?: boolean }) {
  const description = level === 0 ? 'Silent' : level === 10 ? '10 · Max dakka' : String(level);
  return (
    <label
      className={panel ? 'ork-console' : 'ork-volume'}
      title="Sound intensity · 0 is silent · 10 is MAX DAKKA"
    >
      {panel ? (
        <>
          <DakkaMeter level={level} />
          <span>Sound intensity</span>
        </>
      ) : level ? (
        <Volume2 size={16} />
      ) : (
        <VolumeX size={16} />
      )}
      <input
        aria-label="Sound intensity"
        type="range"
        min="0"
        max="10"
        step="1"
        value={level}
        aria-valuetext={description}
        onChange={(event) => onLevel(event.target.valueAsNumber)}
      />
      <span className="ork-readout">{level}</span>
      {panel && <small>Saved instantly on this device</small>}
    </label>
  );
}
