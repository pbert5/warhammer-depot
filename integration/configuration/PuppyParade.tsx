import type { SpriteTap } from './SpriteBanner';
import { FacetedCat } from './PetSprites';
import { nyanVariants, type NyanVariant } from './nyan-cat/variants';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { catWidth, launchDelay } from './neon/flight-motion';
import { useCatFlight } from './neon/use-cat-flight';
import banners from './messages/banners.json';
import { shuffleMessages } from './messages/shuffle';
import './puppy-parade.css';

const captions = [
  'emotional suppawt!',
  'hiii bestie :3',
  'i forgor why i came here',
  'have u tried woofing?',
  'ur doing amazing, pup!',
  'local girl discovers ball',
  'sniff check passed ✔',
  'bork.exe is updating'
];
const coats = ['#ae6b50', '#8172bb', '#423552', '#f49abc', '#dd903d'];
const corners = ['top left', 'bottom left', 'bottom right'];
const pick = (choices: string[]) => choices[Math.floor(Math.random() * choices.length)];
const surprise = () => ({ corner: pick(corners), coat: pick(coats), caption: pick(captions) });

function Eyes({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="none" fill="#412039">
      <g className="puppy-eyes">
        {[-10, 10].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`}>
            <ellipse rx="3.4" ry="4.4" />
            <circle cx="-1" cy="-1.5" r="1.4" fill="white" />
            <ellipse cy="6" rx="4" ry="1.8" fill="#ff88ac" />
          </g>
        ))}
      </g>
    </g>
  );
}

function TransCat({ coat }: { coat: string }) {
  return (
    <svg
      viewBox="0 0 135 76"
      className="puppy-cat"
      fill={coat}
      stroke="#482040"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M66 42Q45 50 41 27Q39 15 32 21Q28 27 35 39Q45 56 66 52Z" className="puppy-tail" />
      <path className="puppy-feet" d="M64 54q-21 14-10 17q7 2 20-12m17-6q9 19 18 12q4-5-9-17" />
      <path d="M49 54q-5-13 13-22q14-5 37 1l6 23q-19 12-46 6Z" />
      {['#5bcffa', '#ffa9bc', 'white', '#ffa9bc', '#5bcffa'].map((colour, index) => (
        <path
          key={index}
          className="trans-trail"
          stroke={colour}
          strokeWidth="5.2"
          strokeLinecap="butt"
          d={`M3 ${35 + index * 5}q13-7 28 0t30 0t32 0`}
          fill="none"
        />
      ))}
      <path d="M57 56q-5 16 5 15q7-1 7-11m11 0q4 15 13 9q5-4-1-11" />
      <path d="M78 28L79 8l14 10q7-2 14 0l14-10l1 21q8 22-21 23Q70 53 78 28Z" />
      <path d="M82 22v-8l7 6m23 0 6-6v9" stroke="none" fill="#ff9dbd" />
      <Eyes x={100} y={33} />
      <path
        d="M96 39q1 4 4 0q3 4 5 0m-35-4 11 1m-10 7 11-3m37-4 11-2m-11 6 10 3"
        fill="none"
        strokeWidth="1.8"
      />
      <path d="M91 17q-15-16-10 4zM91 17q15-12 10 5z" fill="#ff62ac" />
      <circle cx="91" cy="17" r="3.5" fill="#ffd658" />
      <path d="m16 8 3 7 6 3-6 2-3 7-3-7-7-2 7-3Z" fill="#fff27c" strokeWidth="1.6" />
    </svg>
  );
}

function PixelPuppy({ coat }: { coat: string }) {
  return (
    <svg className="pixel-puppy" viewBox="0 0 24 20" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#42223d" d="M4 7V3h3v2h10V3h3v4h2v8h-3v3h-3v-3H8v3H5v-3H2V7Z" />
      <path fill="#fff5df" d="M5 8V6h3v2h8V6h3v2h2v6h-2v2H5v-2H3V8Z" />
      <path fill={coat} d="M5 8V5h2v4h2v5H5Zm12-3h2v3h2v6h-4V9h2Z" />
      <path className="pixel-puppy-eyes" fill="#42223d" d="M8 10h2v2H8zm6 0h2v2h-2z" />
      <path className="pixel-puppy-tongue" fill="#ff82a4" d="M11 14h2v2h-2z" />
      <path fill="#ff93ca" d="M10 5V2h2v2h2V2h2v3Z" />
    </svg>
  );
}

const speeds = [1, 1.85, 0.55];
const reactions = ['wink', 'surprise', 'love'] as const;
const motionQuery = '(prefers-reduced-motion: reduce)';
const firstCrossingDelay = 450;
type Art = 'classic' | 'pixel' | 'poly';

export type NyanFlightPlan = {
  variants: readonly NyanVariant[];
  every: number;
  chance: number;
  jitter: number;
  batch: number;
  limit: number;
  bannerChance: number;
  mean: number;
  sd: number;
};

type Flight = {
  id: number;
  variant: NyanVariant;
  lane: number;
  lanes: number;
  banner?: string;
  width: number;
};

export function findNyanVariant(id?: string): NyanVariant {
  return nyanVariants.find((variant) => variant.id === id) ?? nyanVariants[0];
}

export function CatArt({
  style,
  nyan = findNyanVariant(),
  flying = false
}: {
  style: Art;
  nyan?: NyanVariant;
  flying?: boolean;
}) {
  if (style === 'pixel') {
    const art = flying ? nyan.flight : nyan.preview;
    return (
      <img
        className="puppy-cat puppy-cat--pixel"
        src={art.src}
        width={art.width}
        height={art.height}
        alt=""
        draggable={false}
      />
    );
  }
  if (style === 'poly') return <FacetedCat />;
  return <TransCat coat="#fff7ff" />;
}

function Runner({ style, flight, onPet, onFlightEnd }: {
  style: Art;
  flight: Flight;
  onPet: SpriteTap;
  onFlightEnd: (id: number) => void;
}) {
  const nyan = flight.variant;
  const [speed, setSpeed] = useState(0);
  const [reaction, setReaction] = useState<(typeof reactions)[number]>();
  useEffect(() => {
    if (!reaction) return;
    const timer = window.setTimeout(() => setReaction(undefined), 900);
    return () => window.clearTimeout(timer);
  }, [reaction]);

  const reverse = flight.id % 2 === 1;
  const lane = flight.lanes > 1 ? 0.12 + 0.72 * flight.lane / (flight.lanes - 1) : reverse ? 0.74 : 0.16;
  const controls = useCatFlight({
    kind: flight.banner ? 'banner' : 'roamer',
    moving: true, reverse, lane, speed: speeds[speed], assetId: nyan.id,
    trail: style === 'pixel' ? 'horizontal' : undefined,
    onExit: () => onFlightEnd(flight.id),
    onPet: (actor) => {
      const next = (speed + 1) % speeds.length;
      setSpeed(next);
      setReaction(reactions[next]);
      onPet(actor, style === 'pixel' ? nyan.id : 'trans-cat');
    }
  });
  return (
    <button
      {...controls}
      type="button"
      className={`puppy-runner ${reverse && flight.banner ? 'return-trip' : 'from-left'}`}
      aria-label={`Pet ${style === 'pixel' ? nyan.name : 'the trans cat'}. Speed ${speeds[speed]}×`}
      aria-description="Tap for a banner. Drag to move, flick to throw, or use the arrow keys."
      style={{ '--cat-width': `min(${flight.width}px, 70vw)` } as CSSProperties}
      data-nyan-variant={nyan.id}
      data-flight={flight.banner ? 'banner' : 'roamer'}
      data-lane={flight.lane}
      data-speed={speeds[speed]}
      data-reaction={reaction}
    >
      <CatArt style={style} nyan={nyan} flying />
      {reaction && (
        <svg key={reaction} className="cat-reaction" viewBox="0 0 24 14" shapeRendering="crispEdges" aria-hidden="true">
          <g stroke="#421c50" strokeWidth="1.4" paintOrder="stroke">
            {reaction === 'love' ? (
              <path fill="#ff5a9c" d="M8 3h3v1h2V3h3v1h1v3h-1v1h-1v1h-1v1h-1v1h-2v-1h-1V9H9V8H8V7H7V4h1Z" />
            ) : reaction === 'surprise' ? (
              <path fill="#ffdf59" d="M12 1h4l-4 5h4l-8 7 3-6H8Z" />
            ) : (
              <path fill="#8eeaff" d="M11 1h2v3h2v2h3v2h-3v2h-2v3h-2v-3H9V8H6V6h3V4h2Z" />
            )}
          </g>
          <path fill="#fa79c4" d="M1 4h2v2H1ZM21 8h2v2h-2Z"/>
        </svg>
      )}
      {flight.banner && (
        <span>
          {speed === 1 ? 'ZOOMIES! ×1.85' : speed === 2 ? 'eepy mode ×0.55'
            : flight.banner}
        </span>
      )}
    </button>
  );
}

function selectVariants(variants: readonly NyanVariant[], chance: number, maximum: number) {
  const offered = variants.filter(() => Math.random() * 100 < chance);
  const count = Math.min(offered.length, maximum);
  // A partial Fisher–Yates shuffle gives every successful variant an equal place in the batch.
  for (let index = 0; index < count; index += 1) {
    const chosen = index + Math.floor(Math.random() * (offered.length - index));
    [offered[index], offered[chosen]] = [offered[chosen], offered[index]];
  }
  return offered.slice(0, count);
}

function NyanFlights({ plan, style, onPet, onNyanCrossing }: {
  style: Art;
  plan: NyanFlightPlan;
  onPet: SpriteTap;
  onNyanCrossing?: (crossing: boolean) => void;
}) {
  const [captions] = useState(() => shuffleMessages(banners));
  const [{ flights }, setQueue] = useState({ flights: [] as Flight[], nextCaption: 0 });
  const nextFlight = useRef(0);
  const variants = useRef(plan.variants);
  const variantIds = plan.variants.map(({ id }) => id).join(',');
  const { every, chance, jitter, batch, limit, bannerChance, mean, sd } = plan;
  const crossing = flights.length > 0;

  useLayoutEffect(() => {
    variants.current = plan.variants;
  }, [plan.variants]);

  useEffect(() => {
    if (!crossing) return;
    onNyanCrossing?.(true);
    return () => onNyanCrossing?.(false);
  }, [crossing, onNyanCrossing]);

  const endFlight = useCallback((id: number) => {
    setQueue((queue) => ({
      ...queue,
      flights: queue.flights.filter((flight) => flight.id !== id)
    }));
  }, []);

  useEffect(() => {
    const motion = matchMedia(motionQuery);
    let timeout: number;
    function launch() {
      if (motion.matches || document.hidden) return;
      if (document.querySelector(
        'dialog[open],[aria-modal="true"],.neon-scene__actor[data-dragging="true"],.neon-scene__actor:focus-visible'
      )) {
        timeout = window.setTimeout(launch, 700);
        return;
      }

      const starters = selectVariants(variants.current, chance, batch).map((variant) => ({
        id: nextFlight.current++, variant,
        banner: Math.random() * 100 < bannerChance, width: catWidth(mean, sd)
      }));
      if (starters.length) {
        const startLane = starters[0].id % limit;
        const laneOrder = Array.from({ length: limit }, (_, offset) => {
          const slot = (startLane + offset) % limit;
          const distance = Math.floor(slot / 2);
          return slot % 2 === 0 ? distance : limit - 1 - distance;
        });
        setQueue(({ flights, nextCaption }) => {
          const filled = new Set(flights.map((flight) => flight.lane));
          const free = laneOrder.filter((lane) => !filled.has(lane));
          // Only consume a caption when a banner actually gets a lane.
          let available = 2 - flights.filter((flight) => flight.banner).length;
          const arrivals = starters.slice(0, free.length).map((flight, index) => {
            let banner: string | undefined;
            if (flight.banner && available > 0) {
              banner = captions[nextCaption];
              nextCaption = (nextCaption + 1) % captions.length;
              available--;
            }
            return { ...flight, banner, lane: free[index], lanes: limit };
          });
          return { flights: [...flights, ...arrivals], nextCaption };
        });
      }
      timeout = window.setTimeout(launch, launchDelay(every, jitter));
    }

    function reset() {
      clearTimeout(timeout);
      setQueue((queue) => queue.flights.length ? { ...queue, flights: [] } : queue);
      if (limit > 0 && variantIds && every > 0 && chance > 0 && !motion.matches && !document.hidden) {
        timeout = window.setTimeout(launch, firstCrossingDelay);
      }
    }

    reset();
    motion.addEventListener('change', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      clearTimeout(timeout);
      motion.removeEventListener('change', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [batch, chance, every, jitter, limit, variantIds, bannerChance, mean, sd, captions]);

  return flights.map((flight) => (
    <Runner
      key={flight.id}
      flight={flight}
      style={style}
      onPet={onPet}
      onFlightEnd={endFlight}
    />
  ));
}

export function PuppyParade({
  style,
  nyan,
  interval,
  puppies,
  onPet,
  onNyanCrossing,
  flightPlan,
  paused = false
}: {
  style: Art;
  nyan: NyanVariant;
  interval: number;
  puppies: boolean;
  onPet: SpriteTap;
  onNyanCrossing?: (crossing: boolean) => void;
  flightPlan?: NyanFlightPlan;
  paused?: boolean;
}) {
  const [pup, setPup] = useState(surprise);
  return (
    <div className="puppy-parade" data-puppy-parade-style={style}>
      {!paused && (flightPlan || interval > 0) && (
        <NyanFlights
          style={style}
          plan={flightPlan ?? {
            variants: [nyan], every: interval, chance: 100, jitter: 0, batch: 1, limit: 1,
            bannerChance: 100, mean: style === 'pixel' ? 156 : 110, sd: 0
          }}
          onPet={onPet}
          onNyanCrossing={style === 'pixel' ? onNyanCrossing : undefined}
        />
      )}
      {puppies && (
        <div
          aria-hidden="true"
          className={`puppy-peek ${pup.corner} ${style === 'pixel' ? 'pixel-peek' : ''}`}
          onAnimationIteration={(event) => {
            if (event.animationName === 'puppy-peek') setPup(surprise());
          }}
        >
          {style === 'pixel' ? (
            <PixelPuppy coat={pup.coat} />
          ) : (
            <svg
              viewBox="0 0 86 76"
              fill="#fff5df"
              stroke="#42223d"
              strokeWidth="2.5"
              strokeLinejoin="round"
            >
              <path d="M14 37Q14 9 42 10Q72 9 72 39Q77 65 43 66Q8 67 14 37Z" />
              <path
                fill={pup.coat}
                d="M28 16Q19 4 9 18Q-6 44 10 47Q17 48 28 16ZM58 16Q67 4 77 18Q92 44 76 47Q69 48 58 16Z"
              />
              <ellipse
                cx="32"
                cy="34"
                rx="10"
                ry="12"
                stroke="none"
                fill={pup.coat}
                opacity=".45"
              />
              <Eyes x={43} y={35} />
              <path fill="#ff82a4" d="M38 48v6q5 11 10 0v-6" />
              <path fill="#412039" d="M39 42q4-2 8 0q-4 7-8 0" />
              <path d="M34 46q4 6 9 0q5 6 9 0" />
              <path d="M13 70q-3-18 11-14q9 2 7 14ZM55 70q-2-12 7-14q14-4 11 14Z" />
              <path d="M19 65v5m6-5v5m36-5v5m6-5v5" strokeWidth="1.5" />
              <path fill="#ff93ca" d="M45 15Q35 6 39 4Q43 1 45 6Q53 0 52 7Z" />
            </svg>
          )}
          <span>{pup.caption}</span>
        </div>
      )}
    </div>
  );
}
