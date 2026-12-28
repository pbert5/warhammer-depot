import { createElement, useEffect, useRef, useState } from 'react';

type ModelElement = HTMLElement & { pause?: () => void };
const rotationSpeed = '36deg';

type ModelProps = {
  src: string;
  label: string;
  animated?: boolean;
};

function ModelViewer({ src, label, animated }: ModelProps) {
  const viewer = useRef<ModelElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    let active = true;
    const unavailable = () => setFailed(true);
    element.addEventListener('error', unavailable);

    void import('@google/model-viewer')
      .then(() => {
        if (active) element.setAttribute('src', src);
      })
      .catch(() => {
        if (active) unavailable();
      });

    return () => {
      active = false;
      element.removeEventListener('error', unavailable);
    };
  }, [src]);

  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      const play = animated === true && !motion.matches;
      element.toggleAttribute('autoplay', play);
      element.toggleAttribute('auto-rotate', play);
      if (play) {
        element.setAttribute('auto-rotate-delay', '0');
        element.setAttribute('rotation-per-second', rotationSpeed);
      } else {
        element.removeAttribute('auto-rotate-delay');
        element.removeAttribute('rotation-per-second');
      }
      if (!play) element.pause?.();
    };
    motion.addEventListener('change', sync);
    sync();
    return () => motion.removeEventListener('change', sync);
  }, [animated]);

  if (failed) return <span className="neon-model-unavailable" aria-hidden="true">{label} unavailable</span>;

  return createElement('model-viewer', {
    ref: viewer,
    alt: label,
    'aria-hidden': true,
    tabIndex: -1,
    loading: 'lazy',
    'interaction-prompt': 'none',
    'environment-image': 'neutral',
    'camera-orbit': src.endsWith('.vrm') && src.includes('-v0-') ? '180deg 75deg 105%' : undefined,
    style: { display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }
  });
}

export function NeonModel({ src, label, animated = true }: ModelProps) {
  return <ModelViewer key={src} src={src} label={label} animated={animated} />;
}
