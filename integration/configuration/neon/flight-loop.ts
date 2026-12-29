import { assistFlight, assistFlights, collide, hasActiveThrow, sweepGrab, type Body, type Merge } from './flight-collisions';
import { clamp, type Point } from './flight-motion';

type Flight = Body & {
  advance: (now: number, seconds: number) => boolean;
  exit: () => void;
  merge: (scaleBy: number) => void;
  paint: () => void;
};

// Scheduled flights and the persistent scene are siblings in the same overlay.
// Advance both before solving each pair once, then paint only the final positions.
function createLoop() {
  const flights = new Set<Flight>();
  let previous = 0;
  let frame = 0;

  function finishMerge({ absorbed, survivor, scaleBy }: Merge<Flight>) {
    flights.delete(absorbed);
    absorbed.exit();
    survivor.merge(scaleBy);
  }

  function tick(now: number) {
    const elapsed = clamp((now - previous) / 1000, 0, 0.05);
    previous = now;
    // Limit relative travel even for two small cats thrown at each other.
    const steps = flights.size > 1 ? Math.max(1, Math.ceil(elapsed * 240)) : 1;
    const active = Array.from(flights);
    for (let step = 0; step < steps; step++) {
      for (const flight of active) {
        if (flights.has(flight) && !flight.held && flight.advance(now, elapsed / steps)) {
          flights.delete(flight);
          flight.exit();
        }
      }
      if (step === 0 && flights.size > 1) assistFlights(flights, elapsed);
      const activeThrow = hasActiveThrow(flights);
      for (let i = 0; i < active.length; i++) {
        if (!flights.has(active[i])) continue;
        for (let j = i + 1; j < active.length; j++) {
          const other = active[j];
          if (!flights.has(other)) continue;
          const merge = collide(active[i], other, elapsed / steps, 0, 0, activeThrow);
          if (merge) {
            finishMerge(merge);
            if (merge.absorbed === active[i]) break;
          }
        }
      }
    }
    for (const flight of flights) flight.paint();
    if (flights.size) frame = requestAnimationFrame(tick);
  }

  return (flight: Flight) => {
    if (!flights.size) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
    flights.add(flight);
    return {
      rebound: () => assistFlight(flight, flights, 0, true),
      move: (to: Point, seconds: number) => sweepGrab(flight, flights, to, seconds, finishMerge),
      leave() {
        flights.delete(flight);
        if (!flights.size) cancelAnimationFrame(frame);
      }
    };
  };
}

const loops = new WeakMap<Element, ReturnType<typeof createLoop>>();

export function joinFlights(overlay: Element, flight: Flight) {
  let join = loops.get(overlay);
  if (!join) {
    join = createLoop();
    loops.set(overlay, join);
  }
  return join(flight);
}
