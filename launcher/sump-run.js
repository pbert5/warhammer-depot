'use strict';

const find = (selector) => document.querySelector(selector);
const stage = find('.stage');
const canvas = find('canvas');
const help = find('dialog');
const start = find('#start');
const again = find('#again');
const sound = find('#sound');
const full = find('#full');
const toast = find('#toast');
const controls = new Map();
const keys = { KeyA: 1, ArrowLeft: 1, KeyD: 2, ArrowRight: 2, Space: 4, KeyW: 4, ArrowUp: 4 };
let state = 'loading';
let pending = 0;
let toastTimeout;
let best = 0;
let audio;
try { best = Number(localStorage.getItem('sump-run.best')) || 0; } catch { /* Storage is optional. */ }

function formatTime(ticks) {
  const two = n => String(n).padStart(2, '0');
  return two(Math.floor(ticks / 600)) + ':' + two(Math.floor(ticks / 10) % 60) + '.' + ticks % 10;
}

function showBest() {
  find('.record').hidden = !best;
  find('#best').textContent = formatTime(best);
}
showBest();

// One short, pitch-swept effect per action. Audio is unlocked by a player gesture.
const fx = {
  jump: [150, 420, .12], boost: [280, 820, .15], land: [100, 32, .06],
  scrap: [920, 1750, .11], hurt: [190, 25, .36], checkpoint: [470, 1050, .28],
  won: [290, 1620, .58], respawn: [75, 320, .18],
};
if (!window.AudioContext) sound.hidden = true;
function unlock() {
  if (sound.hidden || sound.getAttribute('aria-pressed') !== 'true') return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  } catch { sound.hidden = true; }
}
function cue(event) {
  if (event === 'checkpoint' || event === 'hurt') {
    clearTimeout(toastTimeout);
    toast.textContent = event === 'checkpoint' ? 'Checkpoint reached' : 'Lost a life';
    toastTimeout = setTimeout(() => { toast.textContent = ''; }, 1100);
  }
  if (!audio || !fx[event] || sound.getAttribute('aria-pressed') !== 'true') return;
  const [from, to, length] = fx[event];
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = event === 'hurt' ? 'sawtooth' : 'triangle';
  oscillator.frequency.setValueAtTime(from, now);
  oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
  gain.gain.setValueAtTime(.12, now);
  gain.gain.exponentialRampToValueAtTime(.001, now + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + length);
}

function render(next, health, scrap, ticks, beacon, total) {
  const time = formatTime(ticks);
  find('#time').textContent = time;
  find('#count').textContent = scrap + '/' + total;
  find('.health').setAttribute('aria-label', health + (health === 1 ? ' life' : ' lives'));
  document.querySelectorAll('.health use').forEach((heart, i) => heart.classList.toggle('empty', i >= health));
  if (next === state) return;
  state = document.body.dataset.state = next;
  const paused = state === 'paused';
  const playing = state === 'playing';
  const won = state === 'won';
  const ready = state === 'ready';
  find('.intro').hidden = !ready;
  find('.hud').hidden = !playing;
  find('.result').hidden = ready || playing;
  if (ready) {
    start.disabled = false;
    start.textContent = 'Start run';
  } else if (playing) {
    if (!help.open) canvas.focus({ preventScroll: true });
  } else {
    releaseAll();
    toast.textContent = '';
    find('.result h2').textContent = paused ? 'Paused' : won ? 'Lift reached' : 'Run over';
    find('.result p').textContent = time + ' · ' + scrap + '/' + total + ' scrap · Sector ' + (beacon + 1);
    find('#restart').hidden = !paused;
    again.textContent = paused ? 'Resume' : 'Run again';
    if (won && (!best || ticks < best)) {
      best = ticks;
      showBest();
      try { localStorage.setItem('sump-run.best', String(ticks)); } catch { /* Private browsing. */ }
    }
    if (!help.open) again.focus({ preventScroll: true });
  }
}

// Held controls and button edges are read once per Godot physics tick. Keep
// each finger/key separate so lifting one never cancels another held button.
window.Sump = {
  render, cue, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  readInput() {
    let bits = pending;
    pending = 0;
    if (help.open) return bits & 16;
    for (const held of controls.values()) bits |= held;
    return bits;
  },
};

function releaseAll() {
  controls.clear();
  pending = 0;
  document.querySelectorAll('.held').forEach(button => button.classList.remove('held'));
}
function command(bits) {
  if (state === 'loading' || help.open) return;
  unlock();
  releaseAll();
  pending = bits;
}
function press(key, bit) {
  if (!['ready', 'playing'].includes(state) || controls.has(key)) return;
  unlock();
  controls.set(key, bit);
  if (bit === 4) pending |= 8;
}
function onBlur() {
  releaseAll();
  if (state === 'playing') pending = 16;
}
window.addEventListener('blur', onBlur);
document.addEventListener('visibilitychange', () => { if (document.hidden) onBlur(); });
window.addEventListener('keydown', event => {
  if (help.open || event.altKey || event.metaKey || event.ctrlKey) return;
  const code = event.code;
  if ((code === 'Enter' || code === 'Space') && event.target.closest?.('button,a')) return;
  if (!(code in keys) && !['KeyP', 'Escape', 'KeyR', 'Enter'].includes(code)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.repeat) return;
  if (code in keys) press(code, keys[code]);
  else if (code === 'KeyR') command(32);
  else if (code === 'Enter' && state !== 'playing') command(state === 'lost' || state === 'won' ? 32 : 16);
  else if (['Escape', 'KeyP'].includes(code) && ['playing', 'paused'].includes(state)) command(16);
}, true);
window.addEventListener('keyup', event => controls.delete(event.code), true);

for (const button of document.querySelectorAll('[data-input]')) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    button.classList.add('held');
    press(event.pointerId, Number(button.dataset.input));
  });
  function release(event) {
    controls.delete(event.pointerId);
    button.classList.remove('held');
  }
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('click', event => {
    // Activation from a keyboard or an accessibility service has no pointer.
    if (!event.detail && ['ready', 'playing'].includes(state)) {
      unlock();
      pending |= Number(button.dataset.input) === 4 ? 8 : Number(button.dataset.input);
    }
  });
  button.addEventListener('contextmenu', event => event.preventDefault());
}
start.onclick = find('#pause').onclick = () => command(16);
again.onclick = () => command(state === 'paused' ? 16 : 32);
find('#restart').onclick = () => command(32);
find('#help').onclick = () => {
  if (state === 'playing') command(16);
  help.showModal();
};
help.onclose = () => {
  if (state === 'paused') again.focus();
  if (state === 'ready') start.focus();
};
sound.onclick = () => {
  sound.setAttribute('aria-pressed', sound.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  unlock();
  cue('scrap');
  if (state === 'playing') canvas.focus();
};
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
  if (state === 'playing') canvas.focus();
};

function sizeCanvas() {
  const width = Math.round(360 * stage.clientWidth / stage.clientHeight);
  if (width !== canvas.width) canvas.width = width;
}
sizeCanvas();
new ResizeObserver(sizeCanvas).observe(stage);

function failed(message) {
  start.hidden = true;
  find('.error').hidden = false;
  find('.error').textContent = message;
}
async function boot() {
  if (!window.Engine) return failed('Game files unavailable. Reload to try again.');
  // This single-threaded build uses browser effects and no AudioWorklet or shared memory.
  if (!window.WebAssembly || !Engine.isWebGLAvailable(2) || !Engine.isFetchAvailable()) {
    return failed("Use a browser with WebAssembly and WebGL 2 enabled to play.");
  }
  const engine = new Engine({
    executable: 'sump-run/game', args: ['--audio-driver', 'Dummy'], canvas, canvasResizePolicy: 0, focusCanvas: false,
    onProgress: (done, total) => {
      if (state !== 'loading' || !done) return;
      const progress = total ? Math.floor(100 * done / total) + '%' : (done / 1048576).toFixed(1) + ' MiB';
      start.textContent = 'Loading ' + progress;
    },
  });
  await engine.startGame();
}
boot().catch(error => {
  console.error(error);
  failed('The game could not start. Reload or try a browser with WebGL 2 enabled.');
});
