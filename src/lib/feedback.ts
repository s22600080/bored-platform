/**
 * 손맛(소리·진동·효과) 모음. 외부 파일 없이 Web Audio로 소리를 직접 만든다.
 * - 소리는 사용자가 누른 뒤에만 난다 (브라우저가 막는다)
 * - 진동은 안드로이드 Chrome 등에서만 된다 (아이폰 Safari는 지원하지 않는다)
 * - 설정(소리/진동 끄기)은 FeedbackProvider가 저장소에서 읽어 알려 준다
 */

import { quietWhenAway } from '@/lib/app';

export interface FeedbackSettings {
  sound: boolean;
  haptics: boolean;
}

let settings: FeedbackSettings = { sound: true, haptics: true };

export function configureFeedback(next: FeedbackSettings) {
  settings = next;
  if (!next.sound) stopAmbient();
}

/* ------------------------------ 오디오 ------------------------------ */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !settings.sound) return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    quietWhenAway(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

interface ToneOptions {
  freq: number;
  to?: number;
  dur: number;
  type?: OscillatorType;
  vol?: number;
  delay?: number;
}

function tone({ freq, to, dur, type = 'sine', vol = 0.12, delay = 0 }: ToneOptions) {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function burstNoise(opts: { dur: number; from: number; to: number; vol?: number; delay?: number }) {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + (opts.delay ?? 0);
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, opts.dur + 0.05);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(opts.from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(opts.to, 1), t0 + opts.dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(opts.vol ?? 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + opts.dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(t0);
  src.stop(t0 + opts.dur + 0.05);
}

/* ------------------------------ 진동 ------------------------------ */

export function vibrate(pattern: number | number[]) {
  if (typeof navigator === 'undefined' || !settings.haptics) return;
  if ('vibrate' in navigator) navigator.vibrate(pattern);
}

export function supportsHaptics(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator;
}

/* ------------------------------ 효과음 ------------------------------ */

export const fx = {
  /** 모든 버튼·링크를 누를 때 나는 아주 작은 틱 */
  tap() {
    tone({ freq: 520, to: 400, dur: 0.04, vol: 0.035 });
  },

  /** 뽁뽁이: 콤보가 쌓일수록 음이 올라간다 */
  pop(combo = 0) {
    const base = 300 + Math.min(combo, 14) * 28;
    tone({ freq: base + 120, to: 90, dur: 0.07, vol: 0.13 });
    burstNoise({ dur: 0.05, from: 2600, to: 900, vol: 0.12 });
  },

  gold() {
    [784, 988, 1175, 1568].forEach((f, i) =>
      tone({ freq: f, dur: 0.16, type: 'triangle', vol: 0.12, delay: i * 0.055 })
    );
  },

  /** 의미 없는 버튼: 단계가 오를수록 높아진다 */
  tick(step = 1) {
    tone({ freq: 360 + Math.min(step, 100) * 7, dur: 0.05, type: 'square', vol: 0.045 });
  },

  success() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone({ freq: f, dur: 0.2, type: 'triangle', vol: 0.13, delay: i * 0.08 })
    );
  },

  fail() {
    tone({ freq: 190, to: 80, dur: 0.28, type: 'sawtooth', vol: 0.09 });
  },

  whoosh() {
    burstNoise({ dur: 0.28, from: 400, to: 3200, vol: 0.18 });
  },

  flip() {
    tone({ freq: 640, dur: 0.03, type: 'square', vol: 0.05 });
    tone({ freq: 960, dur: 0.04, type: 'square', vol: 0.05, delay: 0.04 });
  },

  /** 반응속도: 초록 신호 */
  ready() {
    tone({ freq: 880, dur: 0.12, type: 'sine', vol: 0.16 });
  },

  /** 반응속도 결과: 빠를수록 높은 소리 */
  ding(ms: number) {
    const f = 1500 - Math.min(Math.max(ms, 150), 600);
    tone({ freq: f, dur: 0.35, type: 'sine', vol: 0.14 });
    tone({ freq: f * 2, dur: 0.25, type: 'sine', vol: 0.05 });
  },

  boing() {
    tone({ freq: 260, to: 720, dur: 0.12, type: 'sine', vol: 0.14 });
    tone({ freq: 720, to: 300, dur: 0.22, type: 'sine', vol: 0.12, delay: 0.12 });
  },

  /** 탐험: 구간이 바뀔 때 */
  zone() {
    tone({ freq: 220, to: 440, dur: 0.18, type: 'triangle', vol: 0.1 });
  },
};

/* ------------------------------ 환경음 ------------------------------ */

let ambientNodes: { stop: () => void } | null = null;

export function startAmbient(kind: 'rain' | 'embers') {
  stopAmbient();
  const c = audio();
  if (!c) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 3);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = kind === 'rain' ? 'highpass' : 'lowpass';
  filter.frequency.value = kind === 'rain' ? 1800 : 500;
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(kind === 'rain' ? 0.05 : 0.08, c.currentTime + 1.2);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start();

  // 가끔 똑 떨어지는 소리
  const drip = window.setInterval(() => {
    if (Math.random() < 0.6) {
      tone({
        freq: 900 + Math.random() * 900,
        to: 400,
        dur: 0.09,
        vol: kind === 'rain' ? 0.035 : 0.02,
      });
    }
  }, 700);

  ambientNodes = {
    stop: () => {
      window.clearInterval(drip);
      try {
        gain.gain.cancelScheduledValues(c.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, c.currentTime);
        gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.4);
        src.stop(c.currentTime + 0.45);
      } catch {
        /* 이미 멈춘 경우 */
      }
    },
  };
}

export function stopAmbient() {
  ambientNodes?.stop();
  ambientNodes = null;
}

/* ------------------------------ 폭죽 ------------------------------ */

const CONFETTI_COLORS = ['#ffd23f', '#ff6b9d', '#3ddc97', '#4fd8ff', '#b794ff'];

/** 화면 좌표(x, y)에서 색종이가 터진다. 움직임 줄이기 설정이면 건너뛴다. */
export function burst(x: number, y: number, count = 18) {
  if (typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    const size = 6 + Math.random() * 6;
    piece.setAttribute('aria-hidden', 'true');
    Object.assign(piece.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      width: `${size}px`,
      height: `${size * (Math.random() < 0.5 ? 1 : 0.5)}px`,
      background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      borderRadius: Math.random() < 0.4 ? '50%' : '2px',
      pointerEvents: 'none',
      zIndex: '9999',
    });
    document.body.appendChild(piece);

    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 110;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 40;
    const anim = piece.animate(
      [
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(${dx - size / 2}px, ${dy + 90}px) rotate(${Math.random() * 540}deg)`,
          opacity: 0,
        },
      ],
      { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.2,.8,.3,1)' }
    );
    anim.onfinish = () => piece.remove();
  }
}

/** 요소의 가운데에서 폭죽 */
export function burstFrom(el: Element, count = 18) {
  const rect = el.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, count);
}
