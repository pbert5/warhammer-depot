export type SpriteTap = (actor: HTMLButtonElement, assetId?: string) => void;

// A stationary hold or cancelled capture can still dispatch a browser click.
export function isTap(event: Pick<PointerEvent, 'type' | 'timeStamp' | 'clientX' | 'clientY'>,
  origin: { time: number; x: number; y: number }, moved: boolean) {
  return !moved && event.type === 'pointerup' && event.timeStamp - origin.time < 500 &&
    Math.hypot(event.clientX - origin.x, event.clientY - origin.y) < 4;
}
