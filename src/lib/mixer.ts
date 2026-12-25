/** 환경음 믹서. 음원 파일 없이 잡음을 걸러 만든다. 사용자가 켤 때만 소리가 난다. */
import { quietWhenAway } from '@/lib/app';

export const SOUNDS = [
  { id: 'rain', name: '빗소리', icon: '🌧️' },
  { id: 'wave', name: '파도', icon: '🌊' },
  { id: 'wind', name: '바람', icon: '🍃' },
  { id: 'fire', name: '모닥불', icon: '🔥' },
  { id: 'cafe', name: '카페 웅성임', icon: '☕' },
  { id: 'white', name: '백색소음', icon: '⬜' },
  { id: 'pink', name: '분홍소음', icon: '🌸' },
  { id: 'brown', name: '갈색소음', icon: '🟫' },
] as const;
export type SoundId = (typeof SOUNDS)[number]['id'];

let ctx: AudioContext | null = null;
const live = new Map<SoundId, { gain: GainNode; stop: () => void }>();

function noise(c: AudioContext, color: 'white' | 'pink' | 'brown') {
  const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
  const d = b.getChannelData(0);
  let brown = 0;
  const p = [0, 0, 0];
  for (let i = 0; i < d.length; i += 1) {
    const w = Math.random() * 2 - 1;
    if (color === 'white') d[i] = w * 0.5;
    else if (color === 'brown') {
      brown = (brown + 0.02 * w) / 1.02;
      d[i] = brown * 3.2;
    } else {
      p[0] = 0.99765 * p[0] + w * 0.099;
      p[1] = 0.963 * p[1] + w * 0.2965;
      p[2] = 0.57 * p[2] + w * 1.0527;
      d[i] = (p[0] + p[1] + p[2] + w * 0.1848) * 0.12;
    }
  }
  // 이어 붙는 곳이 튀지 않게 끝을 처음과 섞는다
  const n = 4000;
  for (let i = 0; i < n; i += 1) d[d.length - n + i] = d[d.length - n + i] * (1 - i / n) + d[i] * (i / n);
  const s = c.createBufferSource();
  s.buffer = b;
  s.loop = true;
  s.loopStart = n / c.sampleRate;
  return s;
}

/** 0이면 끈다 */
export function setSound(id: SoundId, volume: number) {
  const now = live.get(id);
  if (volume <= 0) {
    now?.stop();
    live.delete(id);
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
    quietWhenAway(ctx);
  }
  const c = ctx;
  c.resume().catch(() => {});
  if (now) {
    now.gain.gain.setTargetAtTime(volume * 0.5, c.currentTime, 0.1);
    return;
  }
  const src = noise(c, id === 'white' || id === 'rain' ? 'white' : id === 'pink' || id === 'wind' || id === 'wave' ? 'pink' : 'brown');
  const f = c.createBiquadFilter();
  const [type, freq] = ({ rain: ['highpass', 1100], wave: ['lowpass', 700], wind: ['bandpass', 500], fire: ['lowpass', 480], cafe: ['bandpass', 420], white: ['lowpass', 20000], pink: ['lowpass', 20000], brown: ['lowpass', 20000] } as const)[id];
  f.type = type;
  f.frequency.value = freq;
  const swell = c.createGain();
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(volume * 0.5, c.currentTime, 0.3);
  src.connect(f).connect(swell).connect(gain).connect(c.destination);
  src.start();
  let lfo: OscillatorNode | null = null;
  let timer = 0;
  if (id === 'wave' || id === 'wind' || id === 'cafe') {
    lfo = c.createOscillator();
    lfo.frequency.value = { wave: 0.11, wind: 0.07, cafe: 0.6 }[id];
    const depth = c.createGain();
    depth.gain.value = id === 'cafe' ? 0.15 : 0.55;
    swell.gain.value = id === 'cafe' ? 1.2 : 0.75;
    lfo.connect(depth).connect(swell.gain);
    lfo.start();
  }
  if (id === 'fire')
    timer = window.setInterval(() => {
      if (Math.random() > 0.55) return;
      const o = c.createBufferSource();
      const b = c.createBuffer(1, 500, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < 500; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / 500) ** 3;
      o.buffer = b;
      o.connect(gain);
      o.start();
    }, 140);
  live.set(id, {
    gain,
    stop: () => {
      window.clearInterval(timer);
      gain.gain.setTargetAtTime(0, c.currentTime, 0.12);
      src.stop(c.currentTime + 0.7);
      lfo?.stop(c.currentTime + 0.7);
    },
  });
}
export function stopSounds() {
  live.forEach((v) => v.stop());
  live.clear();
}
