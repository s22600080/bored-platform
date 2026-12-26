'use client';

import React, { useEffect, useRef, useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';
import { logResult } from '@/lib/gameStore';
import { slide, solvable15, sudokuSolve, sudokuOk } from '@/lib/rules';
import { Box, Btn, Row, Say, Shell, Stage, circle, field, nowMs, pick, rnd, shuffle, useBest, useLater, useSaved, useTick } from './kit';
import { arrowKey } from '@/lib/keys';

/** 점수 게임이 끝났을 때 */
function useFinish(slug: string, title: string, unit: string, lower = false): [string | false, (n: number) => boolean] {
  const [best, submit] = useBest(slug, lower);
  return [best !== null && `최고 ${best}${unit}`, (n) => { const b = submit(n); logResult({ slug, title, kind: 'play', text: `${n}${unit}`, score: n }); if (b) fx.success(); return b; }];
}
const Pad4 = ({ go }: { go: (d: number) => void }) => (
  <div className="mx-auto grid w-48 grid-cols-3 gap-2">
    <span /><Btn aria-label="위" onClick={() => go(0)}>▲</Btn><span />
    <Btn aria-label="왼쪽" onClick={() => go(3)}>◀</Btn><Btn aria-label="아래" onClick={() => go(2)}>▼</Btn><Btn aria-label="오른쪽" onClick={() => go(1)}>▶</Btn>
  </div>
);
const KEYS: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
/** 판을 먼저 누르지 않아도 화살표 키와 WASD가 듣는다 */
function useArrows(go: (d: number) => void, on: boolean) {
  const fn = useRef(go);
  useEffect(() => { fn.current = go; });
  useEffect(() => {
    if (!on) return;
    const down = (e: KeyboardEvent) => {
      const k = arrowKey(e);
      if (!(k in KEYS) || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return;
      e.preventDefault();
      fn.current(KEYS[k]);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [on]);
}

/* ----------------------------- 숫자 합치기 ----------------------------- */
const addTile = (b: number[]) => { const f = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); const n = [...b]; if (f.length) n[pick(f)] = Math.random() < 0.9 ? 2 : 4; return n; };
const push = (b: number[], d: number) => {
  const n = [...b];
  let gain = 0;
  for (let k = 0; k < 4; k += 1) {
    const idx = [0, 1, 2, 3].map((i) => (d === 3 ? k * 4 + i : d === 1 ? k * 4 + 3 - i : d === 0 ? i * 4 + k : (3 - i) * 4 + k));
    const r = slide(idx.map((i) => b[i]));
    gain += r.gain;
    idx.forEach((i, j) => (n[i] = r.line[j]));
  }
  return { b: n, gain, moved: n.some((v, i) => v !== b[i]) };
};
export function Merge2048() {
  const [g, setG] = useSaved('merge', { b: [] as number[], score: 0 });
  const b = g.b.length === 16 ? g.b : null;
  const [best, finish] = useFinish('number-shape-merge', '숫자 합치기', '점');
  const from = useRef<[number, number] | null>(null);
  const over = !!b && [0, 1, 2, 3].every((d) => !push(b, d).moved);
  const go = (d: number) => {
    if (!b || over) return;
    const r = push(b, d);
    if (!r.moved) return;
    const n = addTile(r.b);
    const score = g.score + r.gain;
    setG({ b: n, score });
    if (r.gain) fx.pop(Math.log2(r.gain));
    if ([0, 1, 2, 3].every((x) => !push(n, x).moved)) finish(score);
  };
  useArrows(go, !!b && !over);
  const fresh = () => setG({ b: addTile(addTile(Array(16).fill(0))), score: 0 });
  return (
    <Shell title="숫자 합치기" hint="같은 숫자끼리 밀어 합쳐요. 화살표 키나 WASD를 쓰거나, 손가락으로 미세요." stats={[`${g.score}점`, best]}>
      {b ? (
        <div role="group" aria-label="4×4 숫자판" className="mx-auto grid max-w-sm touch-none grid-cols-4 gap-2 rounded-xl bg-slate-950 p-2"
          onPointerDown={(e) => { from.current = [e.clientX, e.clientY]; }}
          onPointerUp={(e) => { if (!from.current) return; const x = e.clientX - from.current[0]; const y = e.clientY - from.current[1]; from.current = null; if (Math.max(Math.abs(x), Math.abs(y)) > 24) go(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0); }}>
          {b.map((v, i) => <span key={i} className="flex aspect-square items-center justify-center rounded-lg text-2xl font-bold text-slate-950" style={{ background: v ? `hsl(${50 - Math.log2(v) * 28} 90% 68%)` : '#2b2650' }}>{v || ''}</span>)}
        </div>
      ) : <Box className="text-center">새 판을 눌러 시작하세요.</Box>}
      {over && <Say>더 밀 곳이 없어요. {g.score}점!</Say>}
      <Pad4 go={go} />
      <Btn kind="main" className="w-full" onClick={fresh}>새 판</Btn>
    </Shell>
  );
}

/* ----------------------------- 캔버스 게임 틀 ----------------------------- */
type Phase = 'idle' | 'play' | 'over';
function useRun(finish: (n: number) => boolean) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [score, setScore] = useState(0);
  return { phase, score, setScore, begin: () => { setScore(0); setPhase('play'); fx.ready(); }, end: (n: number) => { setScore(n); setPhase('over'); finish(n); fx.fail(); vibrate(80); } };
}
const StartBar = ({ phase, text, onStart }: { phase: Phase; text: string; onStart: () => void }) => (phase === 'play' ? <Say>{text}</Say> : <><Say>{phase === 'over' ? text : ''}</Say><Btn kind="main" className="w-full" onClick={onStart}>{phase === 'over' ? '다시 하기' : '시작'}</Btn></>);

/* ----------------------------- 장애물 피하기 ----------------------------- */
export function Runner() {
  const [best, finish] = useFinish('obstacle-dodger', '장애물 피하기', '점');
  const run = useRun(finish);
  const s = useRef({ y: 0, v: 0, t: 0, obs: [] as { x: number; w: number; h: number }[], gap: 1 });
  return (
    <Shell title="장애물 피하기" hint="화면을 누르거나 스페이스 키로 점프해요. 점점 빨라져요." stats={[`${run.score}점`, best]}>
      <Stage w={360} h={200} label="달리기 게임" frame={(g, dt, pad) => {
        const o = s.current;
        g.fillStyle = '#15122b'; g.fillRect(0, 0, 360, 200);
        g.fillStyle = '#403a66'; g.fillRect(0, 170, 360, 30);
        if (run.phase === 'play') {
          const speed = 150 + o.t * 7;
          o.t += dt;
          if (pad.hit && o.y === 0) { o.v = 330; fx.boing(); }
          o.v -= (pad.down || pad.keys.has(' ') ? 780 : 1200) * dt;
          o.y = Math.max(0, o.y + o.v * dt);
          if (o.y === 0) o.v = 0;
          o.gap -= dt;
          if (o.gap <= 0) { o.obs.push({ x: 370, w: 14 + rnd(16), h: 18 + rnd(24) }); o.gap = 0.75 + Math.random() * 1 - Math.min(0.25, o.t * 0.006); }
          o.obs.forEach((b) => (b.x -= speed * dt));
          o.obs = o.obs.filter((b) => b.x > -40);
          const n = Math.floor(o.t * 10);
          if (n !== run.score) run.setScore(n);
          if (o.obs.some((b) => b.x < 62 && b.x + b.w > 42 && o.y < b.h - 3)) run.end(n);
        }
        o.obs.forEach((b) => { g.fillStyle = '#ff6b9d'; g.fillRect(b.x, 170 - b.h, b.w, b.h); });
        circle(g, 52, 157 - o.y, 13, '#ffd23f'); circle(g, 56, 154 - o.y, 2, '#0f0c24');
      }} />
      <StartBar phase={run.phase} text={run.phase === 'over' ? `${run.score}점에서 부딪혔어요.` : '누르면 점프!'} onStart={() => { s.current = { y: 0, v: 0, t: 0, obs: [], gap: 1 }; run.begin(); }} />
    </Shell>
  );
}

/* ----------------------------- 마우스 미로 ----------------------------- */
const MAZES = [
  ['S....#...', '####.#.#.', '...#...#.', '.#.#####.', '.#.......', '.#######.', '.......#E'],
  ['S#.....#.', '.#.###.#.', '.#.#.#...', '.#.#.###.', '...#...#.', '####.#.#.', '.....#..E'],
  ['S..#.....', '##.#.###.', '...#.#...', '.###.#.##', '...#.#...', '##.#.###.', '.......#E'],
];
export function MouseMaze() {
  const [lv, setLv] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [msg, setMsg] = useState('노란 출발점을 누르면 시작해요. 누른 채로 분홍 도착점까지!');
  const [best, finish] = useFinish('mouse-maze', '마우스 미로', '초', true);
  const t = useRef({ start: 0, x: 0, y: 0 });
  const C = 40;
  const cell = (x: number, y: number) => MAZES[lv][Math.floor(y / C)]?.[Math.floor(x / C)] ?? '#';
  return (
    <Shell title="마우스 미로" hint="벽에 닿으면 처음부터예요. 세 판을 모두 깨 보세요." stats={[`${lv + 1}번째 미로`, best]}>
      <Stage w={360} h={280} label="미로" frame={(g, _dt, pad) => {
        const o = t.current;
        if (phase !== 'play' && pad.hit && cell(pad.x, pad.y) === 'S') { o.start = nowMs(); o.x = pad.x; o.y = pad.y; setPhase('play'); setMsg('살살 움직여요…'); }
        else if (phase === 'play') {
          const n = Math.ceil(Math.hypot(pad.x - o.x, pad.y - o.y) / 6);
          let bad = !pad.over;
          for (let i = 1; i <= n; i += 1) if (cell(o.x + ((pad.x - o.x) * i) / n, o.y + ((pad.y - o.y) * i) / n) === '#') bad = true;
          o.x = pad.x; o.y = pad.y;
          if (bad) { setPhase('over'); setMsg('벽에 닿았어요! 출발점에서 다시.'); fx.fail(); vibrate(80); }
          else if (cell(o.x, o.y) === 'E') { const sec = Math.round((nowMs() - o.start) / 100) / 10; setPhase('over'); finish(sec); setMsg(`통과! ${sec}초.`); setLv((lv + 1) % MAZES.length); }
        }
        MAZES[lv].forEach((r, y) => [...r].forEach((c, x) => { g.fillStyle = c === '#' ? '#403a66' : c === 'S' ? '#ffd23f' : c === 'E' ? '#ff6b9d' : '#0f0c24'; g.fillRect(x * C, y * C, C, C); }));
        if (phase === 'play') circle(g, o.x, o.y, 6, '#3ddc97');
      }} />
      <Say>{msg}</Say>
    </Shell>
  );
}

/* ----------------------------- 리듬 게임 ----------------------------- */
export function Rhythm() {
  const [best, finish] = useFinish('rhythm-tap', '리듬 게임', '점');
  const run = useRun(finish);
  const [combo, setCombo] = useState(0);
  const [word, setWord] = useState('');
  const s = useRef({ t: 0, notes: [] as { t: number; l: number; ok?: boolean }[], score: 0, combo: 0, seen: new Set<string>(), beat: 0 });
  const LEN = 40;
  const start = () => {
    const notes: { t: number; l: number }[] = [];
    for (let b = 4; b < 88; b += 1) { if (Math.random() < 0.72) notes.push({ t: b * 0.44, l: rnd(3) }); if (b > 30 && Math.random() < 0.2) notes.push({ t: (b + 0.5) * 0.44, l: rnd(3) }); }
    s.current = { t: 0, notes, score: 0, combo: 0, seen: new Set(), beat: 0 };
    setCombo(0); setWord('');
    run.begin();
  };
  const tap = (l: number) => {
    const o = s.current;
    if (run.phase !== 'play') return;
    const n = o.notes.find((x) => x.ok === undefined && x.l === l && Math.abs(x.t - o.t) < 0.19);
    if (!n) return;
    const d = Math.abs(n.t - o.t);
    n.ok = true;
    o.combo += 1;
    o.score += (d < 0.08 ? 100 : 60) + Math.min(o.combo, 20) * 2;
    run.setScore(o.score); setCombo(o.combo); setWord(d < 0.08 ? '완벽!' : '좋아요');
    fx.tick(20 + l * 25);
  };
  return (
    <Shell title="리듬 게임" hint="줄에 닿는 순간 아래 칸을 눌러요. 키보드는 화면을 누른 뒤 A · S · D." stats={[`${run.score}점`, `콤보 ${combo}`, best]}>
      <Stage w={300} h={300} label="리듬 게임 화면" frame={(g, dt, pad) => {
        const o = s.current;
        g.fillStyle = '#0f0c24'; g.fillRect(0, 0, 300, 300);
        [0, 1, 2].forEach((l) => { g.fillStyle = l % 2 ? '#1b1736' : '#231e45'; g.fillRect(l * 100, 0, 100, 300); });
        g.fillStyle = '#ffd23f'; g.fillRect(0, 254, 300, 4);
        if (run.phase !== 'play') return;
        o.t += dt;
        if (Math.floor(o.t / 0.44) > o.beat) { o.beat += 1; if (o.beat % 2 === 0) fx.tap(); }
        ['a', 's', 'd'].forEach((k, l) => { const on = pad.keys.has(k) || pad.keys.has('ㅁㄴㅇ'[l]); if (on && !o.seen.has(k)) tap(l); if (on) o.seen.add(k); else o.seen.delete(k); });
        if (pad.hit && pad.over) tap(Math.min(2, Math.floor(pad.x / 100)));
        o.notes.forEach((n) => {
          if (n.ok === undefined && o.t - n.t > 0.19) { n.ok = false; o.combo = 0; setCombo(0); setWord('놓쳤어요'); }
          const y = 256 - (n.t - o.t) * 170;
          if (n.ok === undefined && y > -20 && y < 310) { g.fillStyle = ['#ff6b9d', '#3ddc97', '#4fd8ff'][n.l]; g.fillRect(n.l * 100 + 10, y - 9, 80, 18); }
        });
        if (o.t > LEN) run.end(o.score);
      }} />
      <div className="grid grid-cols-3 gap-2" data-nofx>{['A', 'S', 'D'].map((k, l) => <button key={k} type="button" aria-label={`${l + 1}번 줄`} onPointerDown={() => tap(l)} className="min-h-14 touch-none rounded-xl border-2 border-slate-600 bg-slate-950 text-lg font-bold active:bg-slate-700">{k}</button>)}</div>
      <StartBar phase={run.phase} text={run.phase === 'over' ? `끝! ${run.score}점` : word} onStart={start} />
    </Shell>
  );
}

/* ----------------------------- 뱀 ----------------------------- */
const MOVE = [-15, 1, 15, -1];
export function Snake() {
  const [best, finish] = useFinish('snake', '길어지는 뱀', '점');
  const [g, setG] = useState({ s: [112, 111, 110], food: 50, on: false, over: false });
  const dir = useRef({ now: 1, next: 1 });
  const start = (d = 1) => { dir.current = { now: 1, next: d === 3 ? 1 : d }; setG({ s: [112, 111, 110], food: 50, on: true, over: false }); };
  // 처음에는 화살표만 눌러도 시작한다. 끝난 뒤에는 누르던 손이 새 판을 열지 않게 단추로만 다시 한다.
  const turn = (d: number) => { if (!g.on && !g.over) start(d); else if ((d + 2) % 4 !== dir.current.now) dir.current.next = d; };
  const score = g.s.length - 3;
  useArrows(turn, !g.over);
  useTick(() => {
    const d = (dir.current.now = dir.current.next);
    const h = g.s[0];
    const n = h + MOVE[d];
    const eat = n === g.food;
    const body = eat ? g.s : g.s.slice(0, -1);
    if (n < 0 || n >= 225 || (d === 1 && n % 15 === 0) || (d === 3 && h % 15 === 0) || body.includes(n)) { setG({ ...g, on: false, over: true }); finish(score); fx.fail(); return; }
    const s = [n, ...body];
    let food = g.food;
    if (eat) { fx.pop(4); do food = rnd(225); while (s.includes(food)); }
    setG({ ...g, s, food });
  }, g.on ? Math.max(80, 190 - score * 4) : null);
  return (
    <Shell title="길어지는 뱀" hint="사과를 먹을수록 길어지고 빨라져요. 화살표를 누르면 시작해요." stats={[`${score}점`, best]}>
      <div role="group" aria-label="뱀 게임판" className="mx-auto grid w-full max-w-sm gap-px rounded-xl bg-slate-950 p-1" style={{ gridTemplateColumns: 'repeat(15, 1fr)' }}>
        {Array.from({ length: 225 }, (_, i) => <span key={i} className={`aspect-square rounded-sm ${g.s[0] === i ? 'bg-amber-400' : g.s.includes(i) ? 'bg-emerald-400' : g.food === i ? 'rounded-full bg-rose-500' : 'bg-slate-900'}`} />)}
      </div>
      <Pad4 go={turn} />
      <StartBar phase={g.on ? 'play' : g.over ? 'over' : 'idle'} text={g.over ? `${score}점에서 끝났어요.` : ''} onStart={() => start()} />
    </Shell>
  );
}

/* ----------------------------- 벽돌 깨기 ----------------------------- */
const bricks = () => Array.from({ length: 40 }, (_, i) => ({ x: 8 + (i % 8) * 43, y: 24 + Math.floor(i / 8) * 18, on: true }));
export function Bricks() {
  const [best, finish] = useFinish('brick-breaker', '벽돌 깨기', '점');
  const run = useRun(finish);
  const [life, setLife] = useState(3);
  const s = useRef({ x: 180, y: 200, vx: 0, vy: 0, p: 180, b: bricks(), life: 3, score: 0, lv: 1 });
  const serve = () => Object.assign(s.current, { x: 180, y: 200, vx: 90 * (Math.random() < 0.5 ? 1 : -1), vy: -190 - s.current.lv * 20 });
  return (
    <Shell title="벽돌 깨기" hint="손가락이나 마우스, 왼쪽·오른쪽 화살표나 A·D로 받침대를 움직여요." stats={[`${run.score}점`, `목숨 ${life}`, best]}>
      <Stage w={360} h={300} label="벽돌 깨기 화면" frame={(g, dt, pad) => {
        const o = s.current;
        g.fillStyle = '#0f0c24'; g.fillRect(0, 0, 360, 300);
        const key = (pad.keys.has('ArrowRight') ? 1 : 0) - (pad.keys.has('ArrowLeft') ? 1 : 0);
        o.p = key ? o.p + key * 330 * dt : pad.over ? pad.x : o.p;
        o.p = Math.max(32, Math.min(328, o.p));
        if (run.phase === 'play') {
          o.x += o.vx * dt; o.y += o.vy * dt;
          if (o.x < 6 || o.x > 354) { o.vx = Math.abs(o.vx) * (o.x < 6 ? 1 : -1); fx.tap(); }
          if (o.y < 6) o.vy = Math.abs(o.vy);
          if (o.vy > 0 && o.y > 274 && o.y < 288 && Math.abs(o.x - o.p) < 38) { o.vy = -Math.abs(o.vy); o.vx = (o.x - o.p) * 6.5; fx.tick(20); }
          const hit = o.b.find((b) => b.on && o.x > b.x - 5 && o.x < b.x + 44 && o.y > b.y - 5 && o.y < b.y + 19);
          if (hit) { hit.on = false; o.vy = -o.vy; o.score += 10; run.setScore(o.score); fx.pop(5); }
          if (o.b.every((b) => !b.on)) { o.lv += 1; o.b = bricks(); serve(); fx.success(); }
          if (o.y > 310) { o.life -= 1; setLife(o.life); if (o.life <= 0) run.end(o.score); else { serve(); fx.fail(); } }
        }
        o.b.forEach((b, i) => { if (b.on) { g.fillStyle = `hsl(${Math.floor(i / 8) * 50} 80% 65%)`; g.fillRect(b.x, b.y, 39, 14); } });
        g.fillStyle = '#ffd23f'; g.fillRect(o.p - 32, 280, 64, 8);
        circle(g, o.x, o.y, 6, '#fff');
      }} />
      <StartBar phase={run.phase} text={run.phase === 'over' ? `${run.score}점!` : ''} onStart={() => { s.current = { ...s.current, b: bricks(), life: 3, score: 0, lv: 1 }; setLife(3); serve(); run.begin(); }} />
    </Shell>
  );
}

/* ----------------------------- 탑 쌓기 ----------------------------- */
export function TowerStack() {
  const [best, finish] = useFinish('tower-stack', '탑 쌓기', '층');
  const run = useRun(finish);
  const s = useRef({ st: [{ x: 110, w: 140 }], x: 0, d: 1, cam: 0 });
  const drop = () => {
    const o = s.current;
    if (run.phase !== 'play') return;
    const top = o.st[o.st.length - 1];
    const l = Math.max(top.x, o.x);
    const r = Math.min(top.x + top.w, o.x + top.w);
    if (r - l <= 2) return run.end(o.st.length - 1);
    const near = Math.abs(o.x - top.x) < 4;
    o.st.push(near ? { ...top } : { x: l, w: r - l });
    if (near) fx.gold(); else fx.tick(o.st.length * 3);
    run.setScore(o.st.length - 1);
    o.x = o.d > 0 ? 0 : 360 - (r - l);
  };
  return (
    <Shell title="탑 쌓기" hint="움직이는 층을 딱 맞춰 멈추세요. 어긋난 만큼 좁아져요." stats={[`${run.score}층`, best]}>
      <Stage w={360} h={300} label="탑 쌓기 화면" frame={(g, dt, pad) => {
        const o = s.current;
        const top = o.st[o.st.length - 1];
        if (run.phase === 'play') { o.x += o.d * (130 + o.st.length * 9) * dt; if (o.x < 0 || o.x + top.w > 360) { o.d = o.x < 0 ? 1 : -1; o.x = Math.max(0, Math.min(360 - top.w, o.x)); } if (pad.hit) drop(); }
        o.cam += (Math.max(0, o.st.length - 8) * 20 - o.cam) * Math.min(1, dt * 6);
        g.fillStyle = '#15122b'; g.fillRect(0, 0, 360, 300);
        o.st.forEach((b, i) => { g.fillStyle = `hsl(${40 + i * 14} 80% 64%)`; g.fillRect(b.x, 275 - i * 20 + o.cam, b.w, 19); });
        if (run.phase === 'play') { g.fillStyle = '#fff'; g.fillRect(o.x, 275 - o.st.length * 20 + o.cam, o.st[o.st.length - 1].w, 19); }
      }} />
      {run.phase === 'play' && <Btn kind="act" className="w-full" onClick={drop}>멈추기</Btn>}
      <StartBar phase={run.phase} text={run.phase === 'over' ? `${run.score}층까지 쌓았어요.` : ''} onStart={() => { s.current = { st: [{ x: 110, w: 140 }], x: 0, d: 1, cam: 0 }; run.begin(); }} />
    </Shell>
  );
}

/* ----------------------------- 틀린 그림 찾기 ----------------------------- */
interface Bit { x: number; y: number; s: number; h: number; k: number }
const drawBit = (b: Bit, i: number) => { const p = { fill: `hsl(${b.h} 80% 62%)` }; return b.k === 0 ? <circle key={i} cx={b.x} cy={b.y} r={b.s} {...p} /> : b.k === 1 ? <rect key={i} x={b.x - b.s} y={b.y - b.s} width={b.s * 2} height={b.s * 2} rx="2" {...p} /> : <polygon key={i} points={`${b.x},${b.y - b.s} ${b.x + b.s},${b.y + b.s} ${b.x - b.s},${b.y + b.s}`} {...p} />; };
const makeDiff = () => {
  const a: Bit[] = shuffle(Array.from({ length: 30 }, (_, i) => i)).slice(0, 20).map((c) => ({ x: 16 + (c % 6) * 34 + rnd(8) - 4, y: 16 + Math.floor(c / 6) * 30 + rnd(8) - 4, s: 7 + rnd(6), h: rnd(12) * 30, k: rnd(3) }));
  const ids = shuffle(a.map((_, i) => i)).slice(0, 5);
  return { a, ids, b: a.map((x, i) => (!ids.includes(i) ? x : i % 3 === 0 ? { ...x, h: (x.h + 150) % 360 } : i % 3 === 1 ? { ...x, k: (x.k + 1) % 3 } : { ...x, s: x.s > 9 ? x.s * 0.55 : x.s * 1.7 })) };
};
export function SpotDiff() {
  const [d, setD] = useState(makeDiff);
  const [found, setFound] = useState<number[]>([]);
  const [left, setLeft] = useState(60);
  const [on, setOn] = useState(false);
  const [round, setRound] = useState(0);
  const [msg, setMsg] = useState('60초 안에 다른 곳 다섯 군데를 오른쪽(아래) 그림에서 찾으세요.');
  const [best, finish] = useFinish('spot-the-difference', '틀린 그림 찾기', '판');
  useTick(() => { if (left > 1) return setLeft(left - 1); setLeft(0); setOn(false); finish(round); setMsg(`시간 끝! ${round}판을 깼어요.`); fx.fail(); }, on ? 1000 : null);
  const tap = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!on) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 200;
    const y = ((e.clientY - r.top) / r.height) * 150;
    const id = d.ids.find((i) => !found.includes(i) && Math.hypot(d.b[i].x - x, d.b[i].y - y) < 15);
    if (id === undefined) { setLeft(Math.max(1, left - 3)); fx.fail(); return setMsg('거긴 같아요. 3초 줄었어요.'); }
    const f = [...found, id];
    fx.ding(300);
    if (f.length === 5) { setRound(round + 1); setD(makeDiff()); setFound([]); setLeft(Math.min(60, left + 20)); setMsg('다 찾았어요! 다음 판, 20초 추가.'); fx.success(); }
    else { setFound(f); setMsg(`${f.length}개 찾았어요.`); }
  };
  const mark = found.map((i) => <circle key={`m${i}`} cx={d.b[i].x} cy={d.b[i].y} r="15" fill="none" stroke="#fff" strokeWidth="2" />);
  return (
    <Shell title="틀린 그림 찾기" stats={[`${left}초`, `찾은 곳 ${found.length} / 5`, `${round}판`, best]}>
      <Say>{msg}</Say>
      <div className="grid gap-2 sm:grid-cols-2">
        <svg viewBox="0 0 200 150" className="rounded-xl bg-slate-950" role="img" aria-label="원래 그림">{on && d.a.map(drawBit)}{mark}</svg>
        <svg viewBox="0 0 200 150" className="cursor-crosshair rounded-xl bg-slate-950" role="img" aria-label="다른 곳이 있는 그림" onClick={tap}>{on && d.b.map(drawBit)}{mark}</svg>
      </div>
      {!on && <Btn kind="main" className="w-full" onClick={() => { setD(makeDiff()); setFound([]); setLeft(60); setRound(0); setOn(true); setMsg('찾아보세요!'); }}>시작</Btn>}
    </Shell>
  );
}

/* ----------------------------- 네모 논리(노노그램) ----------------------------- */
const NONO: [string, string][] = [['하트', '.#.#.##########.###...#..'], ['집', '..#...###.#####.#.#..###.'], ['우산', '.###.#####..#..#.#...##..'], ['버섯', '.###.##########..#...###.'], ['화살표', '..#...###.#####..#....#..'], ['고양이', '#...#######.#.######.###.'], ['컵', '####.########.##########.']];
const clue = (l: string[]) => { const r = l.join('').split('.').map((x) => x.length).filter(Boolean); return r.length ? r : [0]; };
export function Nonogram() {
  const [now, setNow] = useSaved('nonogram-now', { id: 0, c: [] as string[] });
  const id = NONO[now.id] ? now.id : 0;
  const c = now.c.length === 25 ? now.c : (Array(25).fill('.') as string[]);
  const setC = (n: string[]) => setNow({ id, c: n });
  const [mode, setMode] = useState<'#' | 'x'>('#');
  const ans = [...NONO[id][1]];
  const [done, setDone] = useSaved<string[]>('nonogram', []);
  const row = (g: string[], y: number) => g.slice(y * 5, y * 5 + 5).map((v) => (v === '#' ? '#' : '.'));
  const col = (g: string[], x: number) => [0, 1, 2, 3, 4].map((y) => (g[y * 5 + x] === '#' ? '#' : '.'));
  const okRow = (g: string[], y: number) => clue(row(g, y)).join() === clue(row(ans, y)).join();
  const okCol = (g: string[], x: number) => clue(col(g, x)).join() === clue(col(ans, x)).join();
  const all = (g: string[]) => [0, 1, 2, 3, 4].every((i) => okRow(g, i) && okCol(g, i));
  const win = all(c);
  const tap = (i: number) => { if (win) return; const n = c.map((v, k) => (k === i ? (v === mode ? '.' : mode) : v)); setC(n); if (all(n)) { fx.success(); setDone((d) => [...new Set([...d, NONO[id][0]])]); logResult({ slug: 'logic-grid-puzzle', title: '네모 논리 퍼즐', kind: 'play', text: `${NONO[id][0]} 완성` }); } };
  return (
    <Shell title="네모 논리 퍼즐" hint="숫자는 그 줄에 이어서 칠할 칸 수예요. 모두 맞추면 그림이 나와요." stats={[`${id + 1} / ${NONO.length}번`, `완성 ${done.length}개`]}>
      <div className="mx-auto grid w-full max-w-sm gap-1" style={{ gridTemplateColumns: '3rem repeat(5, 1fr)' }}>
        <span />{[0, 1, 2, 3, 4].map((x) => <span key={x} className={`flex flex-col items-center justify-end text-sm font-bold ${okCol(c, x) ? 'text-emerald-400' : ''}`}>{clue(col(ans, x)).map((n, i) => <span key={i}>{n}</span>)}</span>)}
        {[0, 1, 2, 3, 4].map((y) => <React.Fragment key={y}><span className={`flex items-center justify-end pr-1 text-sm font-bold ${okRow(c, y) ? 'text-emerald-400' : ''}`}>{clue(row(ans, y)).join(' ')}</span>{[0, 1, 2, 3, 4].map((x) => { const v = c[y * 5 + x]; return <button key={x} type="button" onClick={() => tap(y * 5 + x)} aria-label={`${y + 1}행 ${x + 1}열 ${v === '#' ? '칠함' : v === 'x' ? '빈칸 표시' : '빈칸'}`} className={`aspect-square rounded text-lg ${v === '#' ? 'bg-amber-400' : 'bg-slate-950'}`}>{v === 'x' ? '✕' : ''}</button>; })}</React.Fragment>)}
      </div>
      <Say>{win ? `완성! ${NONO[id][0]}${NONO[id][0] === '하트' || NONO[id][0] === '화살표' || NONO[id][0] === '고양이' ? '예요' : '이에요'}.` : ''}</Say>
      <Row><Btn kind={mode === '#' ? 'on' : 'sub'} onClick={() => setMode('#')}>칠하기</Btn><Btn kind={mode === 'x' ? 'on' : 'sub'} onClick={() => setMode('x')}>✕ 표시</Btn><Btn onClick={() => { if (c.every((v) => v === '.') || window.confirm('칠한 칸을 모두 지울까요?')) setC(Array(25).fill('.')); }}>모두 지우기</Btn><Btn kind="main" onClick={() => setNow({ id: (id + 1) % NONO.length, c: [] })}>다음 퍼즐</Btn></Row>
    </Shell>
  );
}

/* ----------------------------- 지뢰찾기 ----------------------------- */
const W = 8;
const near = (i: number) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [(i % W) + dx, Math.floor(i / W) + dy])).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < W).map(([x, y]) => y * W + x).filter((k) => k !== i);
export function Mines() {
  // 나갔다 와도 하던 판과 시간이 남는다.
  const [g0, setG0] = useSaved('mines-now', { m: [] as boolean[], open: [] as boolean[], flag: [] as boolean[], shield: 1, end: '', sec: 0, began: 0 });
  const full = (a: boolean[]) => (a.length === 64 ? a : (Array(64).fill(false) as boolean[]));
  const m = g0.m.length === 64 ? g0.m : [];
  const open = full(g0.open);
  const flag = full(g0.flag);
  const { shield, end, sec } = g0;
  const [mode, setMode] = useState<'open' | 'flag'>('open');
  const save = (n: Partial<typeof g0>) => setG0((p) => ({ ...p, ...n }));
  const [best, finish] = useFinish('minesweeper-variant', '지뢰찾기', '초', true);
  // 첫 칸을 연 때부터 잰다. 새로고침하거나 나가 있어도 시간은 간다. 옛 저장에는 sec만 있다
  const passed = (now: number) => Math.max(1, Math.round((g0.began ? (now - g0.began) / 100 : sec * 10)) / 10);
  useTick(() => setG0((p) => ({ ...p, sec: Math.round((nowMs() - (p.began || nowMs() - p.sec * 1000)) / 1000), began: p.began || nowMs() - p.sec * 1000 })), m.length && !end ? 1000 : null);
  const count = (g: boolean[], i: number) => near(i).filter((k) => g[k]).length;
  const tap = (i: number, asFlag = mode === 'flag') => {
    if (end) return;
    // 열린 숫자를 누르면, 깃발을 그 수만큼 꽂았을 때 나머지 이웃을 한꺼번에 연다
    const targets = open[i] ? (count(m, i) && count(flag, i) === count(m, i) ? near(i).filter((k) => !open[k] && !flag[k]) : []) : [i];
    if (!targets.length) return;
    if (asFlag && !open[i]) return save({ flag: flag.map((v, k) => (k === i ? !v : v)) });
    if (flag[i]) return;
    let g = m;
    if (!g.length) { const safe = [i, ...near(i)]; const spots = shuffle(Array.from({ length: 64 }, (_, k) => k).filter((k) => !safe.includes(k))).slice(0, 10); g = Array.from({ length: 64 }, (_, k) => spots.includes(k)); }
    const boom = targets.filter((k) => g[k]);
    if (boom.length) {
      if (shield) { save({ shield: 0, flag: flag.map((v, k) => v || boom.includes(k)) }); fx.boing(); return; }
      save({ end: 'lose' }); fx.fail(); vibrate(150); return;
    }
    const n = [...open];
    const q = [...targets];
    while (q.length) { const k = q.pop() as number; if (n[k]) continue; n[k] = true; if (!count(g, k)) q.push(...near(k).filter((x) => !n[x] && !flag[x])); }
    const won = n.every((v, k) => v || g[k]);
    const time = passed(nowMs());
    save({ m: g, open: n, end: won ? 'win' : '', ...(m.length ? {} : { began: nowMs(), sec: 0 }), ...(won ? { sec: time } : {}) });
    fx.tick(10);
    // 방패를 쓴 판은 완성으로만 남기고 최고 기록에는 넣지 않는다
    if (won) { if (shield) finish(time); else { fx.success(); logResult({ slug: 'minesweeper-variant', title: '지뢰찾기', kind: 'play', text: `${time}초 (방패 씀)` }); } }
  };
  const reset = () => { setG0({ m: [], open: [], flag: [], shield: 1, end: '', sec: 0, began: 0 }); };
  return (
    <Shell title="방패 지뢰찾기" hint="지뢰는 10개. 변형 규칙으로 방패가 하나 있어 한 번은 밟아도 괜찮아요. 첫 칸은 늘 안전해요. 깃발을 다 꽂은 숫자를 누르면 주변이 한 번에 열려요. 최고 기록은 방패를 쓰지 않은 판만 남아요." stats={[`${sec}초`, `남은 깃발 ${10 - flag.filter(Boolean).length}`, shield ? '방패 있음' : '방패 없음', best]}>
      <div className="mx-auto grid max-w-sm grid-cols-8 gap-1">
        {open.map((o, i) => { const bomb = end && m[i]; const n = o ? count(m, i) : 0; return <button key={i} type="button" onClick={() => tap(i)} onContextMenu={(e) => { e.preventDefault(); tap(i, true); }} aria-label={`${Math.floor(i / 8) + 1}행 ${(i % 8) + 1}열 ${o ? n || '비었음' : flag[i] ? '깃발' : '닫힘'}`} className={`aspect-square rounded text-base font-bold ${bomb ? 'bg-rose-600' : o ? 'bg-slate-950' : 'bg-slate-700'}`} style={{ color: ['', '#4fd8ff', '#3ddc97', '#ff9bbf', '#ffd23f', '#ff9b4a', '#fff', '#fff', '#fff'][n] }}>{bomb ? '💣' : o ? n || '' : flag[i] ? '🚩' : ''}</button>; })}
      </div>
      <Say>{end === 'win' ? '모두 찾았어요!' : end === 'lose' ? '펑! 지뢰를 밟았어요.' : ''}</Say>
      <Row><Btn kind={mode === 'open' ? 'on' : 'sub'} onClick={() => setMode('open')}>열기</Btn><Btn kind={mode === 'flag' ? 'on' : 'sub'} onClick={() => setMode('flag')}>🚩 깃발</Btn><Btn kind="main" className="flex-1" onClick={reset}>새 판</Btn></Row>
    </Shell>
  );
}

/* ----------------------------- 타자 ----------------------------- */
const TYPE = '하늘,바다,고양이,떡볶이,자전거,우주선,소나기,도서관,붕어빵,무지개,컴퓨터,강아지,눈사람,초콜릿,비행기,라디오,손전등,아이스크림,미끄럼틀,해바라기,심심해,재미있다,두근두근,반짝반짝'.split(',');
export function Typing() {
  const [on, setOn] = useState(false);
  const [list, setList] = useState<{ w: string; id: number; y: number }[]>([]);
  const [text, setText] = useState('');
  const [n, setN] = useState(0);
  const [life, setLife] = useState(5);
  const [tick, setTick] = useState(0);
  const [msg, setMsg] = useState('바닥에 닿기 전에 낱말을 입력하고 엔터!');
  const [best, finish] = useFinish('typing-survival', '타자 생존', '개');
  useTick(() => {
    const every = Math.max(9, 26 - Math.floor(n / 3));
    const moved = list.map((x) => ({ ...x, y: x.y + 1 + n * 0.03 }));
    const lost = moved.filter((x) => x.y >= 92).length;
    const next = moved.filter((x) => x.y < 92);
    if (tick % every === 0) next.push({ w: pick(TYPE.filter((w) => !next.some((x) => x.w === w))), id: tick, y: 0 });
    setTick(tick + 1);
    setList(next);
    if (lost) { fx.fail(); setLife(life - lost); if (life - lost <= 0) { setOn(false); finish(n); setMsg(`${n}개를 쳤어요!`); } }
  }, on ? 110 : null);
  return (
    <Shell title="타자 생존" stats={[`${n}개`, `목숨 ${Math.max(0, life)}`, best]}>
      <div className="relative h-72 overflow-hidden rounded-xl bg-slate-950" aria-live="off">{list.map((x) => <span key={x.id} className="absolute rounded-lg bg-slate-800 px-3 py-1 font-bold" style={{ top: `${x.y}%`, left: `${(x.id * 37) % 65}%` }}>{x.w}</span>)}</div>
      <Say>{msg}</Say>
      {on ? (
        <form onSubmit={(e) => { e.preventDefault(); const hit = list.find((x) => x.w === text.trim()); setText(''); if (hit) { setList(list.filter((x) => x !== hit)); setN(n + 1); setMsg(''); fx.pop(n % 12); } else setMsg('없는 낱말이에요.'); }}><input className={field} autoFocus autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} aria-label="낱말 입력" /></form>
      ) : <Btn kind="main" className="w-full" onClick={() => { setList([]); setN(0); setLife(5); setTick(0); setMsg(''); setOn(true); }}>시작</Btn>}
    </Shell>
  );
}

/* ----------------------------- 클리커 ----------------------------- */
const SHOP = [{ n: '자동 하품기', base: 15, r: 0.2 }, { n: '심심한 고양이', base: 100, r: 1 }, { n: '붕어빵 기계', base: 900, r: 8 }, { n: '구름 공장', base: 9000, r: 60 }, { n: '달 토끼 방앗간', base: 90000, r: 450 }, { n: '우주 놀이공원', base: 1.1e6, r: 4000 }];
const big = (n: number) => (n >= 1e12 ? `${(n / 1e12).toFixed(2)}조` : n >= 1e8 ? `${(n / 1e8).toFixed(2)}억` : n >= 1e4 ? `${(n / 1e4).toFixed(1)}만` : n < 100 ? String(Math.floor(n * 10) / 10) : String(Math.floor(n)));
export function Clicker() {
  const [g, setG] = useSaved('clicker', { n: 0, total: 0, own: [0, 0, 0, 0, 0, 0], power: 1, at: 0 });
  const own = SHOP.map((_, i) => (typeof g.own[i] === 'number' ? g.own[i] : 0));
  const rate = SHOP.reduce((s, x, i) => s + x.r * own[i], 0);
  const price = (i: number) => Math.ceil(SHOP[i].base * 1.15 ** own[i]);
  const up = 50 * 4 ** (g.power - 1);
  const [away] = useState(() => (g.at ? Math.min(8 * 3600, (nowMs() - g.at) / 1000) * rate : 0));
  const [took, setTook] = useState(false);
  useTick(() => setG((p) => ({ ...p, n: p.n + rate / 2, total: p.total + rate / 2, at: nowMs() })), 500);
  return (
    <Shell title="심심력 키우기" hint="심심력을 모아 더 심심한 것을 들여요. 닫아 두어도 최대 8시간까지 쌓여요." stats={[`초당 ${big(rate)}`, `한 번에 ${g.power}`]}>
      {away > 1 && !took && <Box className="flex flex-wrap items-center justify-between gap-2"><span>자리를 비운 동안 {big(away)}이 쌓였어요.</span><Btn kind="main" onClick={() => { setTook(true); setG((p) => ({ ...p, n: p.n + away, total: p.total + away })); fx.gold(); }}>받기</Btn></Box>}
      <p className="font-display text-center text-5xl text-amber-300">{big(g.n)}</p>
      <button type="button" data-nofx aria-label="심심력 모으기" onClick={() => { setG((p) => ({ ...p, n: p.n + p.power, total: p.total + p.power })); fx.pop(3); }} className="mx-auto block h-36 w-36 rounded-full border-4 border-slate-950 bg-amber-400 text-6xl shadow-[0_8px_0_#c98f00] transition active:translate-y-2 active:shadow-none">🥱</button>
      <ul className="space-y-2">
        <li><Btn className="flex w-full justify-between" disabled={g.n < up} onClick={() => setG((p) => ({ ...p, n: p.n - up, power: p.power + 1 }))}><span>손가락 단련 (한 번에 +1)</span><span>{big(up)}</span></Btn></li>
        {SHOP.map((x, i) => <li key={x.n}><Btn className="flex w-full justify-between gap-2" disabled={g.n < price(i)} onClick={() => { const c = price(i); setG((p) => ({ ...p, n: p.n - c, own: own.map((v, k) => (k === i ? v + 1 : v)) })); fx.success(); }}><span>{x.n} ×{own[i]} <span className="text-slate-300">(초당 +{x.r})</span></span><span>{big(price(i))}</span></Btn></li>)}
      </ul>
    </Shell>
  );
}

/* ----------------------------- 두더지·짝맞추기·숫자 찾기·색 글자 ----------------------------- */
export function Moles() {
  const [on, setOn] = useState(false);
  const [up, setUp] = useState<[number, boolean]>([-1, false]); // 자리, 폭탄인가
  const [n, setN] = useState(0);
  const [left, setLeft] = useState(30);
  const [best, finish] = useFinish('whack-a-mole', '두더지 잡기', '점');
  useTick(() => { if (left > 1) return setLeft(left - 1); setLeft(0); setOn(false); setUp([-1, false]); finish(n); }, on ? 1000 : null);
  useTick(() => setUp([pick([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => i !== up[0])), Math.random() < 0.2]), on ? Math.max(480, 950 - (30 - left) * 16) : null);
  // 손가락은 닿는 순간에, 키보드(click만 온다, detail 0)는 누를 때 잡는다
  const hit = (i: number) => {
    if (up[0] !== i) return;
    setN(Math.max(0, n + (up[1] ? -3 : 1)));
    if (up[1]) fx.fail();
    else fx.pop(n % 12);
    setUp([-1, false]);
  };
  return (
    <Shell title="두더지 잡기" hint="30초 동안 두더지만! 폭탄을 누르면 3점이 깎여요." stats={[`${n}점`, `${left}초`, best]}>
      <div className="mx-auto grid max-w-sm grid-cols-3 gap-3" data-nofx>
        {Array.from({ length: 9 }, (_, i) => <button key={i} type="button" aria-label={up[0] === i ? (up[1] ? '폭탄' : '두더지') : `빈 구멍 ${i + 1}`} disabled={!on} onPointerDown={() => hit(i)} onClick={(e) => { if (e.detail === 0) hit(i); }} className="flex aspect-square items-end justify-center overflow-hidden rounded-full border-b-8 border-amber-900 bg-[#3a2413] text-5xl">{up[0] === i ? (up[1] ? '💣' : '🐹') : ''}</button>)}
      </div>
      <Say>{!on && left === 0 ? `${n}점!` : ''}</Say>
      {!on && <Btn kind="main" className="w-full" onClick={() => { setN(0); setLeft(30); setOn(true); }}>시작</Btn>}
    </Shell>
  );
}
const dealPairs = () => shuffle([...'🐙🌵🍩🚲🎈🦖🍉🪐'].flatMap((x) => [x, x]));
export function CardMatch() {
  const [d, setD] = useState(dealPairs);
  const [open, setOpen] = useState<number[]>([]);
  const [got, setGot] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [best, finish] = useFinish('card-match', '카드 짝맞추기', '번', true);
  const later = useLater();
  const tap = (i: number) => {
    if (got.includes(d[i]) || (open.length < 2 && open.includes(i))) return;
    const o = open.length === 2 ? [i] : [...open, i];
    setOpen(o);
    if (o.length < 2) return;
    setTries(tries + 1);
    if (d[o[0]] === d[o[1]]) { const g = [...got, d[i]]; setGot(g); setOpen([]); fx.ding(300); if (g.length === 8) finish(tries + 1); }
    else later(() => setOpen((now) => (now === o ? [] : now)), 800);
  };
  return (
    <Shell title="카드 짝맞추기" stats={[`두 장씩 ${tries}번`, best]}>
      <div className="mx-auto grid max-w-sm grid-cols-4 gap-2">{d.map((x, i) => { const s = open.includes(i) || got.includes(x); return <button key={i} type="button" onClick={() => tap(i)} aria-label={s ? x : `${i + 1}번 카드`} className={`aspect-square rounded-xl text-4xl ${s ? 'bg-slate-50' : 'bg-indigo-700'}`}>{s ? x : ''}</button>; })}</div>
      <Say>{got.length === 8 ? `${tries}번 만에 다 맞췄어요!` : ''}</Say>
      <Btn kind="main" className="w-full" onClick={() => { setD(dealPairs()); setGot([]); setOpen([]); setTries(0); }}>새 판</Btn>
    </Shell>
  );
}
export function Schulte() {
  const [d, setD] = useState<number[]>([]);
  const [at, setAt] = useState(1);
  const [t0, setT0] = useState(0);
  const [msg, setMsg] = useState('1부터 25까지 차례로 누르세요.');
  const [best, finish] = useFinish('schulte-25', '1부터 25까지', '초', true);
  const tap = (n: number) => { if (n !== at) { fx.fail(); return; } fx.tick(n * 3); if (n === 25) { const s = Math.round((nowMs() - t0) / 100) / 10; setMsg(`${s}초!`); finish(s); } setAt(at + 1); };
  return (
    <Shell title="1부터 25까지" hint="눈 운동이 되는 숫자 찾기예요." stats={[d.length > 0 && at <= 25 && `다음 ${at}`, best]}>
      {d.length > 0 && <div className="mx-auto grid max-w-sm grid-cols-5 gap-1.5" data-nofx>{d.map((n) => <button key={n} type="button" onClick={() => tap(n)} className={`aspect-square rounded-lg text-xl font-bold ${n < at ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-950'}`}>{n}</button>)}</div>}
      <Say>{msg}</Say>
      {(at === 1 || at > 25) && <Btn kind="main" className="w-full" onClick={() => { setD(shuffle(Array.from({ length: 25 }, (_, i) => i + 1))); setAt(1); setT0(nowMs()); setMsg('시작!'); }}>{d.length ? '다시 섞기' : '시작'}</Btn>}
    </Shell>
  );
}
const COLORS: [string, string][] = [['빨강', '#ff5c6c'], ['노랑', '#ffd23f'], ['초록', '#3ddc97'], ['파랑', '#5aa9ff']];
const stroop = () => ({ w: rnd(4), c: rnd(4) });
export function Stroop() {
  const [q, setQ] = useState(stroop);
  const [n, setN] = useState(0);
  const [left, setLeft] = useState(30);
  const [on, setOn] = useState(false);
  const [best, finish] = useFinish('stroop', '색깔 말고 글자 말고', '점');
  useTick(() => { if (left > 1) return setLeft(left - 1); setLeft(0); setOn(false); finish(n); }, on ? 1000 : null);
  return (
    <Shell title="글자 말고 색깔!" hint="글자의 뜻이 아니라 칠해진 색을 고르세요. 30초." stats={[`${n}점`, `${left}초`, best]}>
      <p className="font-display rounded-xl bg-slate-950 py-10 text-center text-6xl" style={{ color: on ? COLORS[q.c][1] : '#837ab3' }}>{on ? COLORS[q.w][0] : left ? '준비' : `${n}점`}</p>
      {on ? <div className="grid grid-cols-2 gap-2">{COLORS.map(([k], i) => <Btn key={k} onClick={() => { if (i === q.c) { setN(n + 1); fx.pop(n % 12); } else { setN(Math.max(0, n - 1)); fx.fail(); } setQ(stroop()); }}>{k}</Btn>)}</div> : <Btn kind="main" className="w-full" onClick={() => { setN(0); setLeft(30); setQ(stroop()); setOn(true); }}>시작</Btn>}
    </Shell>
  );
}

/* ----------------------------- 15퍼즐·불 끄기·하노이·스도쿠 ----------------------------- */
const deal15 = () => { for (;;) { const t = shuffle(Array.from({ length: 16 }, (_, i) => i)); if (solvable15(t)) return t; } };
export function Fifteen() {
  const [t, setT] = useState(deal15);
  const [n, setN] = useState(0);
  const [best, finish] = useFinish('fifteen-puzzle', '15퍼즐', '번', true);
  const win = t.every((v, i) => v === (i + 1) % 16);
  const tap = (i: number) => { const z = t.indexOf(0); const same = Math.floor(i / 4) === Math.floor(z / 4); if (win || !(Math.abs(i - z) === 4 || (same && Math.abs(i - z) === 1))) return; const m = [...t]; [m[i], m[z]] = [m[z], m[i]]; setT(m); setN(n + 1); fx.tick(8); if (m.every((v, k) => v === (k + 1) % 16)) finish(n + 1); };
  return (
    <Shell title="15퍼즐" hint="빈칸 옆 숫자를 눌러 옮겨 1부터 15까지 차례로 놓으세요." stats={[`${n}번 옮김`, best]}>
      <div className="mx-auto grid max-w-xs grid-cols-4 gap-1.5 rounded-xl bg-slate-950 p-2">{t.map((v, i) => (v ? <button key={v} type="button" onClick={() => tap(i)} className={`aspect-square rounded-lg text-2xl font-bold text-slate-950 ${v === i + 1 ? 'bg-emerald-400' : 'bg-amber-400'}`}>{v}</button> : <span key="z" />))}</div>
      <Say>{win ? '완성했어요!' : ''}</Say>
      <Btn kind="main" className="w-full" onClick={() => { setT(deal15()); setN(0); }}>새로 섞기</Btn>
    </Shell>
  );
}
const flip5 = (b: boolean[], i: number) => b.map((v, k) => (k === i || k === i - 5 || k === i + 5 || (k === i - 1 && i % 5) || (k === i + 1 && k % 5) ? !v : v));
const deal5 = () => { let b = Array(25).fill(false) as boolean[]; shuffle(Array.from({ length: 25 }, (_, i) => i)).slice(0, 7).forEach((i) => (b = flip5(b, i))); return b.some(Boolean) ? b : flip5(b, 12); };
export function LightsOut() {
  const [b, setB] = useState(deal5);
  const [n, setN] = useState(0);
  const [best, finish] = useFinish('lights-out', '불 끄기', '번', true);
  const win = !b.some(Boolean);
  return (
    <Shell title="불 끄기" hint="누른 칸과 위아래 양옆이 함께 바뀌어요. 불을 모두 끄세요. 언제나 풀 수 있는 판만 나와요." stats={[`${n}번`, best]}>
      <div className="mx-auto grid max-w-xs grid-cols-5 gap-2">{b.map((v, i) => <button key={i} type="button" aria-pressed={v} aria-label={`${Math.floor(i / 5) + 1}행 ${(i % 5) + 1}열 ${v ? '켜짐' : '꺼짐'}`} onClick={() => { if (win) return; const m = flip5(b, i); setB(m); setN(n + 1); if (!m.some(Boolean)) finish(n + 1); }} className={`aspect-square rounded-xl border-2 ${v ? 'border-amber-200 bg-amber-400 shadow-[0_0_16px_#ffd23f]' : 'border-slate-700 bg-slate-950'}`} />)}</div>
      <Say>{win ? '깜깜해졌어요. 성공!' : ''}</Say>
      <Btn kind="main" className="w-full" onClick={() => { setB(deal5()); setN(0); }}>새 판</Btn>
    </Shell>
  );
}
export function Hanoi() {
  const [size, setSize] = useState(4);
  const [p, setP] = useState<number[][]>([[4, 3, 2, 1], [], []]);
  const [sel, setSel] = useState(-1);
  const [n, setN] = useState(0);
  const win = p[2].length === size;
  const reset = (k: number) => { setSize(k); setP([Array.from({ length: k }, (_, i) => k - i), [], []]); setSel(-1); setN(0); };
  const tap = (i: number) => {
    if (win) return;
    if (sel < 0) { if (p[i].length) setSel(i); return; }
    const d = p[sel][p[sel].length - 1];
    if (sel !== i && (!p[i].length || p[i][p[i].length - 1] > d)) { const m = p.map((x, k) => (k === sel ? x.slice(0, -1) : k === i ? [...x, d] : x)); setP(m); setN(n + 1); fx.tick(d * 10); if (m[2].length === size) { fx.success(); logResult({ slug: 'hanoi', title: '하노이의 탑', kind: 'play', text: `${size}층 ${n + 1}번`, score: n + 1 }); } } else if (sel !== i) fx.fail();
    setSel(-1);
  };
  return (
    <Shell title="하노이의 탑" hint="기둥을 눌러 집고, 옮길 기둥을 눌러 놓아요. 큰 원판은 작은 원판 위에 못 올려요. 오른쪽 기둥으로 다 옮기세요." stats={[`${n}번`, `최소 ${2 ** size - 1}번`]}>
      <div className="grid grid-cols-3 gap-2">{p.map((x, i) => <button key={i} type="button" onClick={() => tap(i)} aria-label={`${i + 1}번 기둥, 원판 ${x.length}개`} className={`flex h-44 flex-col-reverse items-center rounded-xl border-2 pb-2 ${sel === i ? 'border-amber-400 bg-slate-800' : 'border-slate-700 bg-slate-950'}`}>{x.map((d) => <span key={d} className="h-5 rounded-full" style={{ width: `${20 + (d / size) * 72}%`, background: `hsl(${d * 55} 80% 62%)` }} />)}</button>)}</div>
      <Say>{win ? (n === 2 ** size - 1 ? '최소 횟수로 완벽하게!' : '다 옮겼어요!') : ''}</Say>
      <Row>{[3, 4, 5, 6].map((k) => <Btn key={k} kind={size === k ? 'on' : 'sub'} onClick={() => reset(k)}>{k}층</Btn>)}</Row>
    </Shell>
  );
}
/** 답이 하나뿐인 문제. 6은 14칸, 9는 27칸 남짓을 남긴다 */
const makeSudoku = (size: number) => {
  const ans = Array(size * size).fill(0) as number[];
  sudokuSolve(ans, 1, Math.random);
  const given = [...ans];
  let left = ans.length;
  for (const i of shuffle(ans.map((_, k) => k))) {
    if (left <= (size === 9 ? 27 : 14)) break;
    const v = given[i];
    given[i] = 0;
    if (sudokuSolve([...given], 2) !== 1) given[i] = v;
    else left -= 1;
  }
  return { ans, given };
};
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
export function Sudoku() {
  const [size, setSize] = useSaved('sudoku-size', 6);
  return <SudokuBoard key={size} size={size === 9 ? 9 : 6} swap={() => setSize(size === 9 ? 6 : 9)} />;
}
function SudokuBoard({ size, swap }: { size: number; swap: () => void }) {
  const cells = size * size;
  const tall = size === 9 ? 3 : 2;
  const digits = Array.from({ length: size }, (_, i) => i + 1);
  // 나갔다 와도 풀던 문제가 남는다. began은 문제를 처음 본 때, help는 힌트를 썼는지, sec은 다 푼 시간
  const [saved, setSaved] = useSaved(size === 9 ? 'sudoku-nine' : 'sudoku-now', { ans: [] as number[], given: [] as number[], b: [] as number[], memo: [] as number[], began: 0, help: false, sec: 0 });
  const [first] = useState(() => ({ ...makeSudoku(size), began: nowMs(), help: false }));
  const kept = [saved.ans, saved.given, saved.b].every((x) => x.length === cells && x.every((v) => Number.isInteger(v) && v >= 0 && v <= size));
  const p = kept ? saved : first;
  const b = kept ? saved.b : first.given;
  // 메모는 칸마다 작은 숫자들. 숫자 v는 v번째 자리의 비트로 적는다
  const memo = kept && saved.memo.length === cells ? saved.memo : (Array(cells).fill(0) as number[]);
  const save = (n: Partial<typeof saved>) => setSaved({ ans: p.ans, given: p.given, b, memo, began: p.began, help: p.help, sec: 0, ...n });
  const [sel, setSel] = useState(-1);
  const [noting, setNoting] = useState(false);
  const [now, setNow] = useState(nowMs);
  const [best, submit] = useBest(size === 9 ? 'sudoku-nine' : 'mini-sudoku', true);
  const win = b.every((v, i) => v && sudokuOk(b, i, v));
  useTick(() => setNow(nowMs()), win ? null : 1000);
  const fill = (n: number[], help = p.help) => {
    if (!n.every((x, i) => x && sudokuOk(n, i, x))) return save({ b: n, help });
    const sec = Math.max(1, Math.round((nowMs() - p.began) / 100) / 10);
    const timed = p.began > 0 && !help;
    save({ b: n, help, sec: p.began ? sec : 0 });
    if (timed) submit(sec);
    fx.success();
    logResult({ slug: 'mini-sudoku', title: '미니 스도쿠', kind: 'play', text: `${size}×${size} 완성${timed ? ` ${clock(sec)}` : help ? ' (힌트 씀)' : ''}` });
  };
  const put = (v: number) => {
    if (sel < 0 || p.given[sel] || win) return;
    const set = (list: number[], x: number) => list.map((old, i) => (i === sel ? x : old));
    if (!v) return save({ b: set(b, 0), memo: b[sel] ? memo : set(memo, 0) });
    if (noting) return b[sel] ? undefined : save({ memo: set(memo, memo[sel] ^ (1 << v)) });
    fill(set(b, v));
  };
  const time = win ? (kept ? saved.sec : 0) : p.began ? Math.max(0, (now - p.began) / 1000) : 0;
  return (
    <Shell title="미니 스도쿠" hint={`가로, 세로, 굵은 칸 안에 1~${size}가 한 번씩. 겹치면 분홍색으로 보여요. 답은 하나뿐이에요.`} stats={[time > 0 && clock(time), best !== null && `최고 ${clock(best)}`]}>
      <div className="mx-auto grid max-w-sm rounded-lg border-2 border-slate-300" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {b.map((v, i) => {
          const right = i % 3 === 2 && i % size < size - 1;
          const below = Math.floor(i / size) % tall === tall - 1 && i < cells - size;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSel(i)}
              aria-label={`${Math.floor(i / size) + 1}행 ${(i % size) + 1}열 ${v || (memo[i] ? `메모 ${digits.filter((k) => memo[i] & (1 << k)).join(' ')}` : '빈칸')}`}
              className={`aspect-square border border-slate-700 font-bold ${size === 9 ? 'text-lg' : 'text-xl'} ${sel === i ? 'bg-slate-700' : 'bg-slate-950'} ${v && !sudokuOk(b, i, v) ? 'text-sky-400' : p.given[i] ? 'text-slate-100' : 'text-amber-300'}`}
              style={{ borderRightWidth: right ? 3 : undefined, borderBottomWidth: below ? 3 : undefined, borderRightColor: right ? '#c4bbe8' : undefined, borderBottomColor: below ? '#c4bbe8' : undefined }}
            >
              {v || (memo[i] ? <span className={`grid h-full grid-cols-3 content-center font-semibold text-slate-300 ${size === 9 ? 'text-[8px] leading-[10px]' : 'px-0.5 text-[10px] leading-3'}`}>{digits.map((k) => <span key={k}>{memo[i] & (1 << k) ? k : ''}</span>)}</span> : '')}
            </button>
          );
        })}
      </div>
      <Say>{win ? (kept && saved.help ? '완성! 힌트를 써서 최고 기록에는 넣지 않아요.' : '완성!') : sel < 0 ? '칸을 고르고 숫자를 누르세요.' : noting ? '메모 중이에요. 될 것 같은 숫자를 작게 적어 둬요.' : ''}</Say>
      <div className={`grid gap-1.5 ${size === 9 ? 'grid-cols-5' : 'grid-cols-7'}`}>{digits.map((v) => <Btn key={v} className="px-0" onClick={() => put(v)}>{v}</Btn>)}<Btn className="!px-0 !text-xs whitespace-nowrap" onClick={() => put(0)}>지움</Btn></div>
      <Row>
        <Btn kind={noting ? 'on' : 'sub'} aria-pressed={noting} onClick={() => setNoting(!noting)}>메모</Btn>
        <Btn onClick={() => { const i = sel >= 0 && !p.given[sel] && b[sel] !== p.ans[sel] ? sel : b.findIndex((v, k) => v !== p.ans[k]); if (i >= 0) fill(b.map((v, k) => (k === i ? p.ans[i] : v)), true); }}>한 칸 힌트</Btn>
        <Btn onClick={swap}>{size === 9 ? '6×6으로' : '9×9로'}</Btn>
      </Row>
      <Row>
        <Btn kind="main" className="w-full" onClick={() => { const n = makeSudoku(size); setSaved({ ...n, b: n.given, memo: [], began: nowMs(), help: false, sec: 0 }); setNow(nowMs()); setSel(-1); }}>새 문제</Btn>
      </Row>
    </Shell>
  );
}
