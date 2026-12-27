import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import './matrix.css';

const glyphs = '0123456789ABCDEF∴⟐アイウエオカキクケコサシスセソタチツテト';
const pitch = 19;
const rows = 14;

function SignalRain() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const screen = canvas.current;
    if (!screen) return;
    const ctx = screen.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let interval: number | undefined;
    let stop: number | undefined;
    let columns: { head: number; speed: number; chars: string[] }[] = [];
    const glyph = () => glyphs[Math.floor(Math.random() * glyphs.length)];

    const paint = () => {
      ctx.clearRect(0, 0, screen.width, screen.height);
      ctx.font = '13px monospace';
      columns.forEach(({ head, chars }, col) => {
        chars.forEach((char, row) => {
          const y = (Math.floor(head) - row) * pitch;
          if (y < 0 || y > screen.height + pitch) return;
          ctx.fillStyle = row === 0 ? '#c6ffea' : row === 1 ? '#15f9bf' : '#19c15a';
          ctx.globalAlpha = 1 - row / rows;
          ctx.fillText(char, col * pitch, y);
        });
      });
    };

    const resize = () => {
      screen.width = screen.clientWidth;
      screen.height = screen.clientHeight;
      columns = Array.from({ length: Math.ceil(screen.width / pitch) }, () => ({
        head: Math.random() * (screen.height / pitch + rows),
        speed: 0.25 + Math.random() * 0.75,
        chars: Array.from({ length: rows }, glyph)
      }));
      paint();
    };

    const pause = () => {
      window.clearInterval(interval);
      window.clearTimeout(stop);
    };

    const play = () => {
      pause();
      if (reduce.matches) return;
      interval = window.setInterval(() => {
        if (document.hidden) return;
        for (const column of columns) {
          column.head += column.speed;
          if (column.head > screen.height / pitch + rows) column.head = 0;
          column.chars[Math.floor(Math.random() * rows)] = glyph();
        }
        paint();
      }, 90);
      stop = window.setTimeout(pause, 3600);
    };

    resize();
    play();
    window.addEventListener('resize', resize);
    reduce.addEventListener('change', play);
    return () => {
      pause();
      window.removeEventListener('resize', resize);
      reduce.removeEventListener('change', play);
    };
  }, []);

  return <canvas className="matrix-signal__rain" ref={canvas} />;
}

export function MatrixSignal() {
  const { pathname } = useLocation();
  return (
    <div className="matrix-signal" aria-hidden="true">
      <SignalRain />
      <div className="matrix-signal__sync" key={pathname} />
    </div>
  );
}
