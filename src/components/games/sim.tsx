'use client';

import React, { useRef, useState } from 'react';
import { burst, fx, vibrate } from '@/lib/feedback';
import { logResult } from '@/lib/gameStore';
import { Bar, Box, Btn, Row, Say, Shell, Stage, circle, download, nowMs, pick, rnd, useBest, useLater, useSaved, useTick } from './kit';

/* ============================= 장난감 ============================= */
export function CursorCreature() {
  const [name] = useState(() => pick(['몽글이', '두리', '포포', '말랑']));
  const [love, setLove] = useSaved('creature-love', 0);
  const s = useRef({ x: 180, y: 120, vx: 0, vy: 0, joy: 0, sleep: 0, bl: 2, hearts: [] as { x: number; y: number; t: number }[] });
  return (
    <Shell title="따라다니는 생물" hint={`${name}는 손끝을 따라다녀요. 콕 찌르면 좋아하고, 가만두면 잠들어요.`} stats={[`친밀도 ${love}`]}>
      <Stage w={360} h={260} label={`${name}가 돌아다니는 풀밭`} frame={(g, dt, pad) => {
        const o = s.current;
        g.fillStyle = '#17352c'; g.fillRect(0, 0, 360, 260);
        for (let i = 0; i < 40; i += 1) circle(g, (i * 97) % 360, (i * 53) % 260, 2, '#2c5c49');
        const dx = pad.x - o.x; const dy = pad.y - o.y; const d = Math.hypot(dx, dy);
        const go = pad.over && d > 34;
        o.sleep = go || pad.hit ? 0 : o.sleep + dt;
        o.vx += ((go ? dx * 3.2 : 0) - o.vx * 3) * dt; o.vy += ((go ? dy * 3.2 : 0) - o.vy * 3) * dt;
        o.x += o.vx * dt; o.y += o.vy * dt;
        o.joy = Math.max(0, o.joy - dt);
        if (pad.hit && d < 45) { o.joy = 1.4; o.hearts.push({ x: o.x, y: o.y - 26, t: 1 }); setLove((n) => n + 1); fx.boing(); }
        const zz = o.sleep > 4;
        const hop = go ? Math.abs(Math.sin(nowMs() / 110)) * 7 : o.joy ? Math.abs(Math.sin(nowMs() / 80)) * 10 : 0;
        const sq = zz ? 1 + Math.sin(nowMs() / 700) * 0.05 : 1;
        g.save(); g.translate(o.x, o.y - hop); g.scale(1, sq);
        circle(g, -16, -20, 9, '#ff9bbf'); circle(g, 16, -20, 9, '#ff9bbf'); circle(g, 0, 0, 27, '#ffb7d2');
        const ex = Math.max(-4, Math.min(4, dx / 25)); const ey = Math.max(-3, Math.min(3, dy / 25));
        g.strokeStyle = '#0f0c24'; g.lineWidth = 2.5;
        o.bl -= dt; if (o.bl < -0.12) o.bl = 2 + Math.random() * 3;
        if (zz || o.joy || o.bl < 0) [-9, 9].forEach((x) => { g.beginPath(); g.arc(x, -3, 5, o.joy ? Math.PI : 0, o.joy ? 0 : Math.PI); g.stroke(); });
        else [-9, 9].forEach((x) => { circle(g, x, -4, 6, '#fff'); circle(g, x + ex, -4 + ey, 3, '#0f0c24'); });
        g.beginPath(); g.arc(0, 7, o.joy ? 7 : 4, 0, Math.PI); g.stroke();
        g.restore();
        if (zz) { g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText('z z', o.x + 24, o.y - 26 - Math.sin(nowMs() / 500) * 4); }
        o.hearts.forEach((h) => { h.t -= dt; h.y -= 30 * dt; g.globalAlpha = Math.max(0, h.t); g.font = '20px sans-serif'; g.fillText('💛', h.x - 10, h.y); g.globalAlpha = 1; });
        o.hearts = o.hearts.filter((h) => h.t > 0);
      }} />
    </Shell>
  );
}

const TOPS: Record<string, string[]> = { 오므라이스: ['🥦', '🍅', '🌿', '🍤', '🧀', '🌽'], 피자: ['🍕', '🍄', '🫒', '🍍', '🥓', '🌶️'] };
export function FoodDecor() {
  const [dish, setDish] = useState('오므라이스');
  const [tool, setTool] = useState('sauce');
  const s = useRef({ lines: [] as [number, number][][], tops: [] as [string, number, number][], on: false });
  const clear = () => { s.current = { lines: [], tops: [], on: false }; };
  const save = () => { const c = document.querySelector<HTMLCanvasElement>('canvas[data-stage]'); if (c) download('한-접시.png', c.toDataURL('image/png')); logResult({ slug: 'omurice-decorator', title: '한 접시 꾸미기', kind: 'make', text: dish }); };
  return (
    <Shell title="오므라이스·피자 꾸미기" hint="소스로 그림을 그리고 토핑을 올려요.">
      <Row>{Object.keys(TOPS).map((d) => <Btn key={d} kind={dish === d ? 'on' : 'sub'} onClick={() => { setDish(d); setTool('sauce'); clear(); }}>{d}</Btn>)}</Row>
      <Stage w={360} h={260} label={`${dish} 접시`} frame={(g, _dt, pad) => {
        const o = s.current;
        g.fillStyle = '#5b3f8f'; g.fillRect(0, 0, 360, 260);
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(180, 130, 165, 118, 0, 0, 7); g.fill();
        g.fillStyle = dish === '피자' ? '#d9964a' : '#ffd84d'; g.beginPath(); g.ellipse(180, 130, 140, 92, 0, 0, 7); g.fill();
        if (dish === '피자') { g.fillStyle = '#ffd978'; g.beginPath(); g.ellipse(180, 130, 124, 78, 0, 0, 7); g.fill(); }
        if (tool === 'sauce') { if (pad.down) { if (!o.on) o.lines.push([]); o.lines[o.lines.length - 1].push([pad.x, pad.y]); } o.on = pad.down; } else if (pad.hit) { o.tops.push([tool, pad.x, pad.y]); fx.pop(3); }
        g.strokeStyle = '#d3222e'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round';
        o.lines.forEach((l) => { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (l.length === 1) g.lineTo(l[0][0] + 0.1, l[0][1]); g.stroke(); });
        g.font = '30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        o.tops.forEach(([t, x, y]) => g.fillText(t, x, y));
      }} />
      <Row><Btn kind={tool === 'sauce' ? 'on' : 'sub'} onClick={() => setTool('sauce')}>소스</Btn>{TOPS[dish].map((t) => <Btn key={t} aria-label={`토핑 ${t}`} kind={tool === t ? 'on' : 'sub'} onClick={() => setTool(t)}>{t}</Btn>)}</Row>
      <Row><Btn onClick={() => { const o = s.current; if (tool === 'sauce') o.lines.pop(); else o.tops.pop(); }}>하나 되돌리기</Btn><Btn onClick={clear}>새 접시</Btn><Btn kind="main" onClick={save}>PNG 저장</Btn></Row>
    </Shell>
  );
}

export function ScreenBreaker() {
  const [n, setN] = useState(0);
  const s = useRef({ cr: [] as [number, number, number[][]][], bits: [] as { x: number; y: number; vx: number; vy: number; r: number; s: number }[], shake: 0 });
  return (
    <Shell title="화면 부수기" hint="마음껏 두드리세요. 진짜 화면은 살살!" stats={[`${n}번 부숨`]}>
      <Stage w={360} h={260} label="부서지는 화면" frame={(g, dt, pad) => {
        const o = s.current;
        if (pad.hit) {
          const lines = Array.from({ length: 9 }, (_, i) => { let a = (i / 9) * 6.28 + Math.random() * 0.5; let x = pad.x; let y = pad.y; const p = [x, y]; for (let k = 0; k < 5; k += 1) { a += Math.random() * 0.8 - 0.4; x += Math.cos(a) * (8 + rnd(18)); y += Math.sin(a) * (8 + rnd(18)); p.push(x, y); } return p; });
          o.cr = [...o.cr, [pad.x, pad.y, lines] as [number, number, number[][]]].slice(-40);
          for (let i = 0; i < 14; i += 1) o.bits.push({ x: pad.x, y: pad.y, vx: rnd(300) - 150, vy: -rnd(230), r: Math.random() * 6, s: 3 + rnd(8) });
          o.shake = 0.25; setN((v) => v + 1); fx.pop(1); fx.whoosh(); vibrate(25);
        }
        o.shake = Math.max(0, o.shake - dt);
        g.save(); g.translate((Math.random() - 0.5) * o.shake * 40, (Math.random() - 0.5) * o.shake * 40);
        const bg = g.createLinearGradient(0, 0, 360, 260); bg.addColorStop(0, '#2f6fb3'); bg.addColorStop(1, '#7a4bc4'); g.fillStyle = bg; g.fillRect(-20, -20, 400, 300);
        g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(60, 50, 240, 130); g.fillStyle = '#403a66'; g.fillRect(60, 50, 240, 22);
        g.font = '15px sans-serif'; g.fillText('할 일 487개가 남았습니다', 92, 115); g.fillText('[확인]   [확인]   [확인]', 98, 150);
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4;
        o.cr.forEach(([x, y, l]) => { circle(g, x, y, 5, '#0f0c24'); l.forEach((p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }); });
        o.bits.forEach((b) => { b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 6; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = '#dff3ff'; g.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 0.7); g.restore(); });
        o.bits = o.bits.filter((b) => b.y < 280);
        g.restore();
      }} />
      <Btn kind="main" className="w-full" onClick={() => { s.current.cr = []; setN(0); }}>새 화면으로 갈기</Btn>
    </Shell>
  );
}

const ball = () => ({ x: 40 + rnd(280), y: 40 + rnd(180), vx: rnd(80) - 40, vy: rnd(80) - 40, r: 12 + rnd(16), h: rnd(360) });
export function ZeroGravity() {
  const [g0, setG0] = useState(0);
  const [n, setN] = useState(10);
  const s = useRef({ b: Array.from({ length: 10 }, ball), held: -1, px: 0, py: 0 });
  return (
    <Shell title="무중력 놀이터" hint="공을 잡아 던져 보세요. 중력도 켤 수 있어요." stats={[`공 ${n}개`]}>
      <Stage w={360} h={260} label="공들이 떠다니는 공간" frame={(g, dt, pad) => {
        const o = s.current;
        if (pad.hit) o.held = o.b.findIndex((b) => Math.hypot(b.x - pad.x, b.y - pad.y) < b.r + 8);
        if (!pad.down) o.held = -1;
        o.b.forEach((b, i) => {
          if (i === o.held) { b.vx = b.vx * 0.6 + ((pad.x - o.px) / Math.max(dt, 0.008)) * 0.4; b.vy = b.vy * 0.6 + ((pad.y - o.py) / Math.max(dt, 0.008)) * 0.4; b.x = pad.x; b.y = pad.y; } else { b.vy += g0 * 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
          const sp = Math.hypot(b.vx, b.vy); if (sp > 700) { b.vx *= 700 / sp; b.vy *= 700 / sp; }
          if (b.x < b.r || b.x > 360 - b.r) { b.vx = Math.abs(b.vx) * (b.x < b.r ? 0.92 : -0.92); b.x = Math.max(b.r, Math.min(360 - b.r, b.x)); }
          if (b.y < b.r || b.y > 260 - b.r) { b.vy = Math.abs(b.vy) * (b.y < b.r ? 0.85 : -0.85); b.y = Math.max(b.r, Math.min(260 - b.r, b.y)); }
        });
        for (let i = 0; i < o.b.length; i += 1) for (let j = i + 1; j < o.b.length; j += 1) {
          const a = o.b[i]; const b = o.b[j]; const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; const over = a.r + b.r - d;
          if (over <= 0) continue;
          const nx = dx / d; const ny = dy / d; const ma = a.r ** 2; const mb = b.r ** 2; const m = ma + mb;
          a.x -= nx * over * (mb / m); a.y -= ny * over * (mb / m); b.x += nx * over * (ma / m); b.y += ny * over * (ma / m);
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (v < 0) { const k = (1.9 * v) / m; a.vx += k * mb * nx; a.vy += k * mb * ny; b.vx -= k * ma * nx; b.vy -= k * ma * ny; }
        }
        o.px = pad.x; o.py = pad.y;
        g.fillStyle = '#0f0c24'; g.fillRect(0, 0, 360, 260);
        o.b.forEach((b) => { circle(g, b.x, b.y, b.r, `hsl(${b.h} 80% 62%)`); circle(g, b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.22, 'rgba(255,255,255,.6)'); });
      }} />
      <Row><Btn kind="main" disabled={n >= 30} onClick={() => { s.current.b.push(ball()); setN(n + 1); }}>공 넣기</Btn><Btn disabled={n <= 1} onClick={() => { s.current.b.pop(); setN(n - 1); }}>빼기</Btn><Btn kind={g0 ? 'on' : 'sub'} aria-pressed={g0 !== 0} onClick={() => setG0(g0 ? 0 : 1)}>중력 {g0 ? '끄기' : '켜기'}</Btn><Btn onClick={() => s.current.b.forEach((b) => { b.vx = rnd(900) - 450; b.vy = rnd(900) - 450; })}>흔들기</Btn></Row>
    </Shell>
  );
}

const LOADS = ['심심함을 압축하는 중', '고양이에게 허락받는 중', '구름을 다운로드하는 중', '커피가 식기를 기다리는 중', '0과 1을 짝지어 주는 중', '진행률을 그럴듯하게 꾸미는 중', '방금 한 일을 잊어버리는 중', '양말 한 짝을 찾는 중', '우주에 안부를 묻는 중', '거의 다 됐다고 말하는 중'];
export function FakeLoading() {
  const [p, setP] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [done, setDone] = useSaved('fake-loading', 0);
  const [on, setOn] = useState(false);
  useTick(() => {
    const back = Math.random() < 0.08;
    const n = p > 95 ? p + Math.random() * 0.7 : back ? Math.max(0, p - 7) : p + Math.random() * 3.4;
    if (Math.random() < 0.13 || back) setLog((l) => [back ? '앗, 조금 뒤로 갔어요. 원래 그래요' : pick(LOADS), ...l].slice(0, 6));
    if (n >= 100) { setP(100); setOn(false); setDone((d) => d + 1); setLog((l) => ['완료! 달라진 것은 없습니다', ...l]); fx.success(); } else setP(n);
  }, on ? 180 : null);
  return (
    <Shell title="가짜 로딩바" hint="아무것도 불러오지 않아요. 구경만 하세요." stats={[`완료한 로딩 ${done}번`]}>
      <p className="font-display text-center text-5xl text-amber-300">{Math.floor(p)}%</p>
      <Bar label="업데이트 설치" value={p} />
      <ul className="min-h-36 space-y-1 rounded-xl bg-slate-950 p-4 font-mono text-sm">{log.map((l, i) => <li key={i} className={i ? 'text-slate-300' : 'text-emerald-300'}>&gt; {l}…</li>)}</ul>
      <Btn kind="main" className="w-full" disabled={on} onClick={() => { setP(0); setLog(['시작하는 척하는 중']); setOn(true); }}>{p >= 100 ? '한 번 더 기다리기' : '업데이트 시작'}</Btn>
    </Shell>
  );
}

/* ============================= 시뮬레이션 ============================= */
const eok = (n: number) => (n >= 10000 ? `${(n / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}조` : n >= 1 ? `${Math.round(n).toLocaleString('ko-KR')}억` : `${Math.round(n * 10000).toLocaleString('ko-KR')}만`);
const BUY: [string, string, number][] = [['🍗', '치킨 한 마리', 0.0002], ['📱', '최신 휴대폰', 0.015], ['🚗', '자동차', 0.4], ['🏠', '서울 아파트', 15], ['🏝️', '작은 섬', 80], ['🏢', '빌딩', 500], ['⚽', '축구단', 1500], ['✈️', '여객기', 2000], ['🎡', '놀이공원', 3000]];
export function Trillion() {
  const [own, setOwn] = useSaved('trillion', [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const cnt = BUY.map((_, i) => (typeof own[i] === 'number' ? own[i] : 0));
  const spent = BUY.reduce((s, b, i) => s + b[2] * cnt[i], 0);
  const left = 10000 - spent;
  const add = (i: number, k: number) => { const c = Math.min(k, Math.floor((left + 1e-9) / BUY[i][2])); if (c <= 0) return fx.fail(); setOwn(cnt.map((v, x) => (x === i ? v + c : v))); fx.pop(i); };
  return (
    <Shell title="1조 원 탕진" hint="값은 재미를 위한 어림값이에요." stats={[`남은 돈 ${eok(left)} 원`, `쓴 돈 ${eok(spent)} 원`]}>
      <Bar label="탕진율(%)" value={spent / 100} />
      <Say>{left < 1 ? '거의 다 썼어요. 대단한 씀씀이!' : ''}</Say>
      <ul className="space-y-2">{BUY.map(([e, n, p], i) => <li key={n} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-950/70 p-3 text-sm"><span className="text-2xl" aria-hidden="true">{e}</span><span className="flex-1"><b>{n}</b><br /><span className="text-slate-300">{eok(p)} 원 · {cnt[i].toLocaleString()}개</span></span><Btn disabled={!cnt[i]} aria-label={`${n} 환불`} onClick={() => setOwn(cnt.map((v, k) => (k === i ? v - 1 : v)))}>−1</Btn><Btn kind="main" disabled={left < p} aria-label={`${n} 사기`} onClick={() => add(i, 1)}>+1</Btn><Btn disabled={left < p} aria-label={`${n} 100개 사기`} onClick={() => add(i, 100)}>+100</Btn></li>)}</ul>
      <Row><Btn onClick={() => { logResult({ slug: 'spend-one-trillion', title: '1조 원 탕진', kind: 'play', text: `${eok(spent)} 원 씀` }); setOwn(BUY.map(() => 0)); }}>기록하고 처음부터</Btn></Row>
    </Shell>
  );
}

const MIX: [string, string, string][] = [['💧', '🔥', '♨️ 증기'], ['💧', '🌱', '🌳 나무'], ['💧', '🪨', '🏖️ 모래'], ['🔥', '🪨', '🌋 용암'], ['🌬️', '🔥', '⚡ 번개'], ['🌬️', '💧', '☁️ 구름'], ['☁️', '💧', '🌧️ 비'], ['☁️', '❄️', '☃️ 눈사람'], ['🌬️', '🧊', '❄️ 눈'], ['💧', '🌬️', '☁️ 구름'], ['💧', '❄️', '🧊 얼음'], ['🌳', '🔥', '🪵 숯'], ['🏖️', '🔥', '🪟 유리'], ['🌧️', '🌱', '🌸 꽃'], ['🌸', '🌬️', '🐝 벌'], ['🐝', '🌸', '🍯 꿀'], ['🌧️', '☀️', '🌈 무지개'], ['🔥', '🔥', '☀️ 해'], ['🌳', '🌳', '🌲 숲'], ['🌲', '🐝', '🐻 곰'], ['🌱', '☀️', '🌾 밀'], ['🌾', '🪨', '🥣 가루'], ['🥣', '💧', '🍞 반죽'], ['🍞', '🔥', '🥐 빵'], ['🥐', '🍯', '🧇 꿀빵'], ['🌋', '💧', '🏝️ 섬'], ['🏝️', '🌳', '🌴 야자수'], ['🪟', '☀️', '🔍 돋보기'], ['⚡', '🪟', '💡 전구'], ['💧', '💧', '🌊 바다'], ['🌊', '⚡', '🐟 물고기'], ['🐟', '🌳', '🐦 새'], ['🐦', '🔥', '🐦‍🔥 불새'], ['🌬️', '🪨', '🏜️ 사막'], ['🏜️', '🌱', '🌵 선인장'], ['🌬️', '🌊', '🌀 태풍'], ['🌬️', '🌬️', '🧊 얼음']];
const BASIC = ['💧 물', '🔥 불', '🪨 돌', '🌬️ 바람', '🌱 씨앗'];
const TOTAL = new Set([...BASIC, ...MIX.map((m) => m[2])]).size;
export function Alchemy() {
  const [got, setGot] = useSaved<string[]>('alchemy', BASIC);
  const [a, setA] = useState('');
  const [msg, setMsg] = useState('재료 두 개를 차례로 눌러 섞어 보세요. 같은 것끼리도 돼요.');
  const list = [...new Set([...BASIC, ...got.filter((x) => typeof x === 'string')])];
  const tap = (x: string) => {
    if (!a) return setA(x);
    const p = a.split(' ')[0]; const q = x.split(' ')[0];
    setA('');
    const r = MIX.find((m) => (m[0] === p && m[1] === q) || (m[0] === q && m[1] === p));
    if (!r) { fx.tap(); return setMsg(`${p} + ${q} = 아무 일도 없었어요.`); }
    if (list.includes(r[2])) return setMsg(`${p} + ${q} = ${r[2]} (이미 있어요)`);
    setGot([...list, r[2]]); setMsg(`새 발견! ${p} + ${q} = ${r[2]}`); fx.gold(); logResult({ slug: 'element-alchemy-sandbox', title: '재료 조합', kind: 'play', text: r[2] });
  };
  const hint = MIX.find((m) => !list.includes(m[2]) && list.some((x) => x.startsWith(`${m[0]} `)) && list.some((x) => x.startsWith(`${m[1]} `)));
  return (
    <Shell title="재료 조합 샌드박스" stats={[`발견 ${list.length} / ${TOTAL}`]}>
      <Bar label="도감" value={list.length} max={TOTAL} />
      <Say>{a ? `${a} + ?` : msg}</Say>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{list.map((x) => <button key={x} type="button" aria-pressed={a === x} onClick={() => tap(x)} className={`min-h-20 rounded-xl border-2 p-1 text-sm ${a === x ? 'border-amber-400 bg-slate-800' : 'border-slate-700 bg-slate-950'}`}><span className="block text-3xl" aria-hidden="true">{x.split(' ')[0]}</span>{x.split(' ')[1]}</button>)}</div>
      <Row><Btn disabled={!hint} onClick={() => hint && setMsg(`힌트: ${hint[0]}에 무언가를 섞으면…`)}>{hint ? '힌트' : '모두 발견했어요!'}</Btn><Btn onClick={() => setGot(BASIC)}>처음부터</Btn></Row>
    </Shell>
  );
}

const DAY: [string, number, number, number, number][] = [['잠자기', -12, 0, 1, 0], ['공부·일', 9, 9, -3, 0], ['운동', 11, 2, 5, 0], ['친구 만나기', 6, 0, 9, 0], ['집안일', 6, 5, 0, 0], ['멍 때리기', -4, 0, 4, 0], ['게임·영상', 2, 0, 6, 0], ['밥 먹기', -7, 0, 4, 0]];
const DAY_ICON = ['😴', '📚', '🏃', '👫', '🧹', '🌫️', '🎮', '🍚'];
export function DaySim() {
  const [plan, setPlan] = useSaved<number[]>('day-plan', [0, 0, 0, 7, 1, 1, 7, 1, 2, 7, 6, 0]);
  const slots = Array.from({ length: 12 }, (_, i) => (DAY[plan[i]] ? plan[i] : 0));
  const [res, setRes] = useState<null | { e: number; w: number; j: number; notes: string[] }>(null);
  const [brush, setBrush] = useState(1);
  const run = () => {
    let e = 55; let w = 0; let j = 40; const notes: string[] = [];
    slots.forEach((k, i) => { const [n, cost, work, joy] = DAY[k]; const tired = e < 20 && cost > 0; w += tired ? work / 2 : work; j += tired ? joy / 2 - 2 : joy; e = Math.max(0, Math.min(100, e - cost)); if (tired && notes.length < 3) notes.push(`${i * 2}시: 너무 지쳐서 ${n}의 효과가 절반이었어요.`); });
    const sleep = slots.filter((k) => k === 0).length * 2; const eat = slots.filter((k) => k === 7).length;
    if (sleep < 6) { e -= 20; notes.push(`잠을 ${sleep}시간밖에 못 잤어요.`); } if (sleep > 10) notes.push('잠이 보약이지만 하루가 짧았어요.'); if (!eat) { e -= 15; j -= 10; notes.push('밥을 한 끼도 안 먹었어요.'); }
    if (!notes.length) notes.push('무리 없이 흘러간 하루예요.');
    const c = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
    setRes({ e: c(e), w: c(w * 2), j: c(j), notes }); logResult({ slug: 'daily-schedule-simulator', title: '하루 시간표', kind: 'play', text: `기쁨 ${c(j)} 성과 ${c(w * 2)}` }); fx.success();
  };
  return (
    <Shell title="하루 시간표 시뮬레이터" hint="할 일을 고르고 시간 칸을 눌러 채운 뒤 하루를 살아 보세요. 게임용 계산이라 실제 건강 조언은 아니에요.">
      <Row>{DAY.map((d, i) => <Btn key={d[0]} kind={brush === i ? 'on' : 'sub'} aria-pressed={brush === i} onClick={() => setBrush(i)}>{DAY_ICON[i]} {d[0]}</Btn>)}</Row>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{slots.map((k, i) => <button key={i} type="button" onClick={() => { setPlan(slots.map((v, x) => (x === i ? brush : v))); setRes(null); }} className="min-h-16 rounded-xl border border-slate-600 bg-slate-950 text-sm"><span className="block text-xs text-slate-300">{i * 2}~{i * 2 + 2}시</span>{DAY_ICON[k]} {DAY[k][0]}</button>)}</div>
      <Btn kind="main" className="w-full" onClick={run}>이 하루 살아 보기</Btn>
      {res && <Box className="space-y-3"><Bar label="남은 에너지" value={res.e} color="#3ddc97" /><Bar label="성과" value={res.w} color="#ffd23f" /><Bar label="기쁨" value={res.j} color="#ff6b9d" /><ul className="list-disc pl-5">{res.notes.map((n) => <li key={n}>{n}</li>)}</ul></Box>}
    </Shell>
  );
}

const TICK = [{ n: '두부전자', v: 0.022, s: 50000 }, { n: '붕어빵식품', v: 0.012, s: 12000 }, { n: '심심코인', v: 0.07, s: 1000 }];
export function MockStock() {
  const [px, setPx] = useState(TICK.map((t) => Array(30).fill(t.s) as number[]));
  const [cash, setCash] = useState(1e6);
  const [own, setOwn] = useState([0, 0, 0]);
  const [day, setDay] = useState(0);
  const [on, setOn] = useState(false);
  const [news, setNews] = useState('30일 동안 거래해 보세요. 하루는 1.2초예요.');
  const [best, submit] = useBest('mock-stock-crypto');
  const now = px.map((p) => p[p.length - 1]);
  const worth = Math.round(cash + own.reduce((s, n, i) => s + n * now[i], 0));
  useTick(() => {
    let hit = -1; let m = 1;
    if (Math.random() < 0.16) { hit = rnd(3); m = Math.random() < 0.5 ? 1.18 : 0.84; setNews(`${TICK[hit].n}, ${m > 1 ? '새 제품이 인기!' : '창고에 고양이 난입, 생산 차질'}`); }
    const next = px.map((p, i) => [...p.slice(1), Math.max(10, Math.round(p[p.length - 1] * Math.exp((Math.random() + Math.random() - 1) * TICK[i].v * 2.4) * (i === hit ? m : 1)))]);
    setPx(next); setDay(day + 1);
    if (day + 1 >= 30) { const w = Math.round(cash + own.reduce((s, n, i) => s + n * next[i][29], 0)); setOn(false); submit(w); setNews(`끝! ${w.toLocaleString()}원 (${(w / 1e4 - 100).toFixed(1)}%)`); logResult({ slug: 'mock-stock-crypto', title: '가상 투자', kind: 'play', text: `${(w / 1e4 - 100).toFixed(1)}%`, score: w }); }
  }, on ? 1200 : null);
  const trade = (i: number, all: boolean, buy: boolean) => { const q = buy ? (all ? Math.floor(cash / now[i]) : Math.min(1, Math.floor(cash / now[i]))) : all ? own[i] : Math.min(1, own[i]); if (!q) return fx.fail(); setCash(cash + (buy ? -1 : 1) * q * now[i]); setOwn(own.map((v, k) => (k === i ? v + (buy ? q : -q) : v))); fx.flip(); };
  return (
    <Shell title="가상 주식·코인" hint="값은 무작위로 움직여요. 실제 투자와 다르고, 여기서 벌었다고 실제로 벌 수 있다는 뜻은 아니에요." stats={[`${day} / 30일`, `내 돈 ${worth.toLocaleString()}원`, best !== null && `최고 ${best.toLocaleString()}원`]}>
      <Say>{news}</Say>
      {TICK.map((t, i) => { const lo = Math.min(...px[i]); const hi = Math.max(...px[i]) || 1; const up = now[i] >= px[i][28]; return (
        <div key={t.n} className="rounded-xl bg-slate-950/70 p-3 text-sm"><div className="flex justify-between"><b>{t.n}</b><span className={up ? 'text-rose-300' : 'text-[#8fc4ff]'}>{up ? '▲' : '▼'} {now[i].toLocaleString()}원 · {own[i]}주</span></div>
          <svg viewBox="0 0 290 50" className="my-2 w-full" aria-hidden="true"><polyline fill="none" stroke={up ? '#ff8fa3' : '#5aa9ff'} strokeWidth="2" points={px[i].map((v, k) => `${k * 10},${46 - ((v - lo) / (hi - lo || 1)) * 42}`).join(' ')} /></svg>
          <Row><Btn kind="main" disabled={!on || cash < now[i]} onClick={() => trade(i, false, true)}>1주 사기</Btn><Btn disabled={!on || cash < now[i]} onClick={() => trade(i, true, true)}>몽땅 사기</Btn><Btn kind="act" disabled={!on || !own[i]} onClick={() => trade(i, false, false)}>1주 팔기</Btn><Btn disabled={!on || !own[i]} onClick={() => trade(i, true, false)}>몽땅 팔기</Btn></Row></div>); })}
      <p className="text-sm">현금 {Math.round(cash).toLocaleString()}원</p>
      {day >= 30 || (!on && !day) ? <Btn kind="main" className="w-full" onClick={() => { setPx(TICK.map((t) => Array(30).fill(t.s))); setCash(1e6); setOwn([0, 0, 0]); setDay(0); setNews('장이 열렸어요.'); setOn(true); }}>{day ? '다시 하기' : '시작 (100만 원)'}</Btn> : <Btn className="w-full" onClick={() => setOn(!on)}>{on ? '잠깐 멈추기' : '이어 하기'}</Btn>}
    </Shell>
  );
}

const ERAS: [number, string][] = [[1900, '초가집과 논, 우물가의 마을'], [1930, '전차가 다니기 시작한 거리'], [1960, '낮은 집들 사이로 공장 굴뚝이 솟아요'], [1980, '아파트 단지와 넓은 도로'], [2000, '유리 건물과 네온사인'], [2020, '초고층 건물과 다시 늘어난 공원'], [2050, '상상 속 미래: 옥상 숲과 하늘길']];
export function CityTime() {
  const [y, setY] = useState(1900);
  const [on, setOn] = useState(false);
  useTick(() => { if (y >= 2050) setOn(false); else setY(y + 1); }, on ? 90 : null);
  const era = [...ERAS].reverse().find((e) => y >= e[0]) ?? ERAS[0];
  return (
    <Shell title="시간에 따른 도시 변화" hint="어느 가상의 도시가 1900년부터 2050년까지 변해 가는 모습이에요." stats={[`${y}년`]}>
      <Stage w={360} h={220} label={`${y}년의 도시: ${era[1]}`} frame={(g) => {
        const t = (y - 1900) / 150; const smog = Math.max(0, 1 - Math.abs(y - 1975) / 35);
        const sky = g.createLinearGradient(0, 0, 0, 180); sky.addColorStop(0, `hsl(${210 - smog * 160} ${60 - smog * 35}% ${62 - t * 22}%)`); sky.addColorStop(1, `hsl(${40} 50% ${80 - smog * 20}%)`); g.fillStyle = sky; g.fillRect(0, 0, 360, 220);
        g.fillStyle = `hsl(${100 - smog * 40} ${45 - smog * 20}% ${36 + (y > 2005 ? 6 : 0)}%)`; g.fillRect(0, 170, 360, 50);
        for (let i = 0; i < 18; i += 1) {
          const born = 1900 + ((i * 37) % 95); const x = (i * 83) % 344; if (y < born && i > 4) continue;
          const age = Math.min(1, (y - born) / 40 + 0.15); const tall = 14 + Math.max(0, (y - 1950) / 100) * (40 + ((i * 29) % 95)) * age; const w = 20 + (i % 3) * 6;
          if (y < 1945) { g.fillStyle = '#8a6a45'; g.fillRect(x, 156, w, 14); g.fillStyle = '#c9a35c'; g.beginPath(); g.moveTo(x - 4, 157); g.lineTo(x + w / 2, 143); g.lineTo(x + w + 4, 157); g.fill(); }
          else { g.fillStyle = `hsl(${220 + (i % 4) * 18} ${15 + t * 30}% ${38 + (i % 5) * 6}%)`; g.fillRect(x, 170 - tall, w, tall); g.fillStyle = y > 1990 ? '#ffe9a3' : '#d8c9a0'; for (let h = 174 - tall; h < 164; h += 8) for (let k = 3; k < w - 4; k += 7) if ((h * k + i) % 3 < 2) g.fillRect(x + k, h, 3, 4); if (y > 2030) { g.fillStyle = '#3ddc97'; g.fillRect(x - 1, 167 - tall, w + 2, 4); } }
        }
        if (smog > 0.2) [60, 250].forEach((x) => { g.fillStyle = '#7a5148'; g.fillRect(x, 110, 11, 60); for (let k = 0; k < 4; k += 1) circle(g, x + 6 + Math.sin(nowMs() / 900 + k) * 8, 104 - k * 15 - ((nowMs() / 60) % 15), 7 + k * 3, `rgba(90,85,95,${smog * 0.5})`); });
        g.fillStyle = y < 1935 ? '#b08d57' : '#3b3a45'; g.fillRect(0, 186, 360, 18);
        const c = (nowMs() / 30) % 400; if (y > 1935) { g.fillStyle = '#ff6b9d'; g.fillRect(c - 30, 189, 20, 9); } if (y > 1960) { g.fillStyle = '#ffd23f'; g.fillRect(380 - c, 194, 18, 8); } if (y > 2035) { g.fillStyle = '#fff'; g.fillRect(c * 1.2 - 30, 40, 18, 5); }
        const trees = y < 1940 ? 9 : y < 2005 ? 3 : 10; for (let i = 0; i < trees; i += 1) { const x = (i * 41 + 12) % 355; g.fillStyle = '#5b3a22'; g.fillRect(x, 172, 3, 11); circle(g, x + 1, 169, 7, '#3f9a5c'); }
      }} />
      <Say>{era[0]}년 무렵: {era[1]}</Say>
      <input type="range" min="1900" max="2050" value={y} onChange={(e) => { setOn(false); setY(Number(e.target.value)); }} aria-label="연도" className="h-11 w-full accent-amber-400" />
      <Btn kind="main" className="w-full" onClick={() => { if (y >= 2050) setY(1900); setOn(!on); }}>{on ? '멈추기' : '시간 흘려보내기'}</Btn>
    </Shell>
  );
}

const BLD: [string, string, number, number, number, number][] = [['🌳', '공원', 30, 0, 8, 0], ['🏠', '집', 50, 0, 0, 4], ['🏪', '가게', 90, 6, 0, 0], ['🏫', '학교', 150, -2, 14, 0], ['🏭', '공장', 180, 16, -12, 0], ['🏢', '빌딩', 320, 22, 0, 6]];
export function CityBuilder() {
  const [g, setG] = useSaved('city', { map: Array(49).fill(-1) as number[], gold: 300, day: 1 });
  const map = Array.from({ length: 49 }, (_, i) => (BLD[g.map[i]] ? g.map[i] : -1));
  const [tool, setTool] = useState(1);
  const sum = (k: 3 | 4 | 5) => map.reduce((s, v) => s + (v >= 0 ? BLD[v][k] : 0), 0);
  const people = sum(5);
  const joy = Math.max(0, Math.min(100, 50 + sum(4) - Math.max(0, people - 20)));
  const jobs = map.filter((v) => v === 2 || v === 4 || v === 5).length * 4;
  const inc = Math.round((sum(3) * Math.min(1, jobs ? people / jobs : 0) + people * 0.5) * (0.5 + joy / 100));
  useTick(() => setG((p) => ({ ...p, gold: p.gold + inc, day: p.day + 1 })), 2000);
  const tap = (i: number) => { if (tool < 0) { if (map[i] < 0) return; setG((p) => ({ ...p, gold: p.gold + Math.floor(BLD[map[i]][2] / 2), map: map.map((v, k) => (k === i ? -1 : v)) })); return; } if (map[i] >= 0 || g.gold < BLD[tool][2]) return fx.fail(); setG((p) => ({ ...p, gold: p.gold - BLD[tool][2], map: map.map((v, k) => (k === i ? tool : v)) })); fx.pop(tool + 2); };
  return (
    <Shell title="가상 도시 건설" hint="집으로 주민을 늘리고, 가게로 돈을 벌고, 공원으로 행복을 지켜요. 가게와 공장은 일할 주민이 있어야 돌아가요. 저절로 저장돼요." stats={[`${g.day}일`, `금화 ${g.gold}`, `하루 +${inc}`, `주민 ${people}`]}>
      <Bar label="행복" value={joy} color="#3ddc97" />
      <div className="mx-auto grid max-w-md grid-cols-7 gap-1 rounded-xl bg-emerald-950 p-2">{map.map((v, i) => <button key={i} type="button" onClick={() => tap(i)} aria-label={`${Math.floor(i / 7) + 1}행 ${(i % 7) + 1}열 ${v >= 0 ? BLD[v][1] : '빈 땅'}`} className="aspect-square rounded bg-emerald-800 text-2xl hover:bg-emerald-700">{v >= 0 ? BLD[v][0] : ''}</button>)}</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{BLD.map((b, i) => <Btn key={b[1]} kind={tool === i ? 'on' : 'sub'} aria-pressed={tool === i} onClick={() => setTool(i)}>{b[0]} {b[1]} {b[2]}</Btn>)}<Btn kind={tool < 0 ? 'on' : 'sub'} onClick={() => setTool(-1)}>철거 (반값)</Btn></div>
      {g.gold < 30 && inc === 0 && <Btn onClick={() => setG({ map: Array(49).fill(-1), gold: 300, day: 1 })}>막혔다면 새 도시로</Btn>}
    </Shell>
  );
}

/* ----------------------------- 생태계 ----------------------------- */
interface Life { x: number; y: number; a: number; e: number; k: 0 | 1 } // 0 토끼, 1 여우
function Eco({ slug, title, hint, watch }: { slug: string; title: string; hint: string; watch?: boolean }) {
  const [grow, setGrow] = useState(3);
  const [fast, setFast] = useState(1);
  const [cnt, setCnt] = useState([24, 5, 60]);
  const [hist, setHist] = useState<number[][]>([]);
  const born = (k: 0 | 1): Life => ({ x: rnd(360), y: rnd(220), a: Math.random() * 6.3, e: 6, k });
  const s = useRef<{ l: Life[]; p: [number, number][]; t: number; seed: number }>({ l: [], p: [], t: 0, seed: 0 });
  const reset = () => { s.current = { l: [...Array.from({ length: 24 }, () => born(0)), ...Array.from({ length: 5 }, () => born(1))], p: Array.from({ length: 60 }, () => [rnd(360), rnd(220)]), t: 0, seed: 0 }; };
  return (
    <Shell title={title} hint={hint} stats={[`🐇 ${cnt[0]}`, `🦊 ${cnt[1]}`, `풀 ${cnt[2]}`]}>
      <Stage w={360} h={220} label={`풀밭: 토끼 ${cnt[0]}마리, 여우 ${cnt[1]}마리`} frame={(g, raw) => {
        const o = s.current;
        if (!o.l.length && !o.p.length) reset();
        for (let step = 0; step < fast; step += 1) {
          const dt = raw;
          o.seed += grow * 3.2 * dt;
          while (o.seed > 1) { o.seed -= 1; if (o.p.length < 160) o.p.push([rnd(360), rnd(220)]); }
          const add: Life[] = [];
          o.l.forEach((c) => {
            const speed = c.k ? 43 : 32; let tx = 0; let ty = 0; let bd = c.k ? 75 : 45;
            if (c.k) o.l.forEach((r) => { if (r.k || r.e <= 0) return; const d = Math.hypot(r.x - c.x, r.y - c.y); if (d < 7 && c.e < 14) { r.e = -1; c.e += 5; } else if (d < bd && c.e < 12) { bd = d; tx = r.x - c.x; ty = r.y - c.y; } });
            else { const fox = o.l.find((f) => f.k && Math.hypot(f.x - c.x, f.y - c.y) < 32); if (fox) { tx = c.x - fox.x; ty = c.y - fox.y; } else o.p.forEach((p, i) => { const d = Math.hypot(p[0] - c.x, p[1] - c.y); if (d < 6) { o.p.splice(i, 1); c.e += 2.4; } else if (d < bd) { bd = d; tx = p[0] - c.x; ty = p[1] - c.y; } }); }
            c.a = tx || ty ? Math.atan2(ty, tx) : c.a + (Math.random() - 0.5) * 6 * dt;
            c.x = (c.x + Math.cos(c.a) * speed * dt + 360) % 360; c.y = (c.y + Math.sin(c.a) * speed * dt + 220) % 220;
            c.e -= (c.k ? 0.42 : 0.5) * dt;
            if (c.e > (c.k ? 13 : 10) && o.l.length + add.length < 140) { c.e /= 2; add.push({ ...born(c.k), x: c.x, y: c.y, e: c.e }); }
          });
          o.l = o.l.filter((c) => c.e > 0).concat(add);
          // 바깥에서 가끔 새 식구가 들어온다: 화면이 영영 비지 않게
          if (Math.random() < dt * 0.12 && o.l.filter((c) => !c.k).length < 4) o.l.push(born(0), born(0));
          if (Math.random() < dt * 0.05 && !o.l.some((c) => c.k)) o.l.push(born(1), born(1));
        }
        o.t += raw;
        if (o.t > 1) { o.t = 0; const r = o.l.filter((c) => !c.k).length; const n = [r, o.l.length - r, o.p.length]; setCnt(n); setHist((h) => [...h, n].slice(-60)); }
        g.fillStyle = '#1d4a36'; g.fillRect(0, 0, 360, 220);
        o.p.forEach(([x, y]) => { g.fillStyle = '#6fd487'; g.fillRect(x, y, 3, 5); });
        g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        o.l.forEach((c) => g.fillText(c.k ? '🦊' : '🐇', c.x, c.y));
      }} />
      <svg viewBox="0 0 295 70" className="w-full rounded-xl bg-slate-950" role="img" aria-label="개체 수 변화 그래프">{[0, 1, 2].map((k) => <polyline key={k} fill="none" strokeWidth="2" stroke={['#ffd23f', '#ff6b9d', '#6fd487'][k]} points={hist.map((h, i) => `${i * 5},${66 - Math.min(62, h[k] * 0.55)}`).join(' ')} />)}</svg>
      <p className="text-xs text-slate-300">노랑 토끼 · 분홍 여우 · 초록 풀. 풀이 늘면 토끼가 늘고, 토끼가 늘면 여우가 뒤따라 늘어요.</p>
      {!watch && <><label className="block text-sm">풀이 자라는 속도 {grow}<input type="range" min="1" max="6" value={grow} onChange={(e) => setGrow(Number(e.target.value))} className="h-11 w-full accent-emerald-400" /></label><Row><Btn onClick={() => { for (let i = 0; i < 6; i += 1) s.current.l.push(born(0)); }}>🐇 +6</Btn><Btn onClick={() => { s.current.l.push(born(1), born(1)); }}>🦊 +2</Btn><Btn onClick={() => { reset(); setHist([]); logResult({ slug, title, kind: 'play', text: '새 풀밭 시작' }); }}>처음부터</Btn></Row></>}
      <Row>{[1, 2, 4].map((k) => <Btn key={k} kind={fast === k ? 'on' : 'sub'} onClick={() => setFast(k)}>{k}배속</Btn>)}</Row>
    </Shell>
  );
}
export const Ecosystem = () => <Eco slug="virtual-ecosystem" title="가상 생태계" hint="풀, 토끼, 여우의 균형을 직접 조절해 보세요." />;
export const EcoWatch = () => <Eco watch slug="ecosystem-watching" title="생태계 바라보기" hint="아무것도 하지 않아도 돌아가요. 가만히 바라보세요." />;

/* ----------------------------- 가상 실험실 ----------------------------- */
const LABG = [['지구', 9.8], ['달', 1.62], ['화성', 3.71], ['목성', 24.8]] as [string, number][];
export function Lab() {
  const [exp, setExp] = useState<'swing' | 'throw'>('swing');
  const [len, setLen] = useState(1);
  const [ang, setAng] = useState(30);
  const [v, setV] = useState(14);
  const [w, setW] = useState(0);
  const s = useRef({ th: 0.5, om: 0, x: 0, y: 0, vx: 0, vy: 0, fly: false, path: [] as [number, number][] });
  const [dist, setDist] = useState<number | null>(null);
  const G = LABG[w][1];
  const fire = () => { const r = (ang * Math.PI) / 180; Object.assign(s.current, { x: 0, y: 0, vx: v * Math.cos(r), vy: v * Math.sin(r), fly: true, path: [] }); setDist(null); fx.whoosh(); };
  const ideal = (v * v * Math.sin((2 * ang * Math.PI) / 180)) / G;
  const scale = Math.min(12, 310 / Math.max(ideal, 1), 170 / Math.max((v * Math.sin((ang * Math.PI) / 180)) ** 2 / (2 * G), 1));
  return (
    <Shell title="가상 실험실" hint="변수 하나만 바꾸고 무엇이 달라지는지 보세요. 공기 저항은 없다고 가정했어요.">
      <Row><Btn kind={exp === 'swing' ? 'on' : 'sub'} onClick={() => setExp('swing')}>진자</Btn><Btn kind={exp === 'throw' ? 'on' : 'sub'} onClick={() => setExp('throw')}>공 던지기</Btn></Row>
      <Stage w={360} h={220} label={exp === 'swing' ? '흔들리는 진자' : '공 던지기'} frame={(g, dt) => {
        const o = s.current; g.fillStyle = '#0f1a2e'; g.fillRect(0, 0, 360, 220);
        if (exp === 'swing') { for (let i = 0; i < 8; i += 1) { o.om -= (G / len) * Math.sin(o.th) * (dt / 8); o.th += o.om * (dt / 8); } const L = 60 + len * 45; const x = 180 + Math.sin(o.th) * L; const y = 14 + Math.cos(o.th) * L; g.strokeStyle = '#c4bbe8'; g.lineWidth = 3; g.beginPath(); g.moveTo(180, 14); g.lineTo(x, y); g.stroke(); circle(g, x, y, 14, '#ffd23f'); }
        else { if (o.fly) { o.x += o.vx * dt * 1.5; o.vy -= G * dt * 1.5; o.y += o.vy * dt * 1.5; o.path.push([o.x, o.y]); if (o.y <= 0) { o.fly = false; o.y = 0; o.x = ideal; setDist(ideal); fx.pop(4); } } g.fillStyle = '#3f8f5b'; g.fillRect(0, 200, 360, 20); g.strokeStyle = '#8cf0c4'; g.lineWidth = 2; g.beginPath(); o.path.forEach(([x, y], i) => (i ? g.lineTo(20 + x * scale, 195 - y * scale) : g.moveTo(20 + x * scale, 195 - y * scale))); g.stroke(); circle(g, 20 + o.x * scale, 195 - o.y * scale, 7, '#ff6b9d'); }
      }} />
      <Row>{LABG.map(([n], i) => <Btn key={n} kind={w === i ? 'on' : 'sub'} onClick={() => setW(i)}>{n}</Btn>)}</Row>
      {exp === 'swing' ? (
        <><label className="block text-sm">줄 길이 {len.toFixed(1)}m<input type="range" min="0.2" max="3" step="0.1" value={len} onChange={(e) => setLen(Number(e.target.value))} className="h-11 w-full accent-amber-400" /></label><Row><Btn onClick={() => { s.current.th = 0.35; s.current.om = 0; }}>살짝 당겨 놓기</Btn><Btn onClick={() => { s.current.th = 1.1; s.current.om = 0; }}>크게 당겨 놓기</Btn></Row><Box>작게 흔들 때 한 번 왕복하는 시간: 약 <b>{(2 * Math.PI * Math.sqrt(len / G)).toFixed(2)}초</b>. 추의 무게는 상관없어요. 줄이 길수록, 중력이 약할수록 느려져요.</Box></>
      ) : (
        <><label className="block text-sm">각도 {ang}도<input type="range" min="5" max="85" value={ang} onChange={(e) => setAng(Number(e.target.value))} className="h-11 w-full accent-amber-400" /></label><label className="block text-sm">속력 초속 {v}m<input type="range" min="4" max="30" value={v} onChange={(e) => setV(Number(e.target.value))} className="h-11 w-full accent-amber-400" /></label><Btn kind="main" className="w-full" onClick={fire}>던지기</Btn><Box>{dist === null ? '몇 도로 던져야 가장 멀리 갈까요?' : <>날아간 거리 <b>{dist.toFixed(1)}m</b>. 같은 속력이면 45도일 때 가장 멀리 가고, 30도와 60도는 거리가 같아요.</>}</Box></>
      )}
    </Shell>
  );
}

/* ----------------------------- 단계별 세계 건설 ----------------------------- */
const AGES = [{ n: '빈 행성', need: 0, e: '🪨' }, { n: '바다가 생김', need: 20, e: '🌊' }, { n: '첫 숲', need: 60, e: '🌲' }, { n: '동물들', need: 140, e: '🦌' }, { n: '첫 마을', need: 280, e: '🛖' }, { n: '도시', need: 500, e: '🏙️' }, { n: '우주 정거장', need: 900, e: '🛰️' }];
export function WorldSteps() {
  const [g, setG] = useSaved('world', { pt: 0, last: 0, name: '이름 없는 별' });
  const [msg, setMsg] = useState('세 가지 힘 중 하나를 써 보세요.');
  const lv = AGES.filter((a) => g.pt >= a.need).length - 1;
  const later = useLater();
  const [cool, setCool] = useState(false);
  const act = (n: string, lo: number, hi: number) => { const got = lo + rnd(hi - lo + 1); const before = lv; const pt = Math.max(0, g.pt + got); setG({ ...g, pt }); const after = AGES.filter((a) => pt >= a.need).length - 1; setMsg(after > before ? `새 시대! ${AGES[after].e} ${AGES[after].n}` : `${n}: ${got >= 0 ? '+' : ''}${got} 생명력`); if (after > before) { fx.success(); burst(window.innerWidth / 2, window.innerHeight / 2, 30); logResult({ slug: 'stepwise-world-building', title: '단계별 세계 건설', kind: 'make', text: AGES[after].n }); } else fx.tick(lv * 10 + 10); setCool(true); later(() => setCool(false), 500); };
  const nx = AGES[lv + 1];
  return (
    <Shell title="단계별 세계 건설" hint="힘을 모아 일곱 단계까지 세계를 키워요. 저절로 저장되니 며칠에 걸쳐 해도 돼요." stats={[`${lv + 1}단계 ${AGES[lv].n}`, `생명력 ${g.pt}`]}>
      <input value={g.name} maxLength={14} onChange={(e) => setG({ ...g, name: e.target.value })} aria-label="세계 이름" className="w-full bg-transparent text-center text-lg font-bold" />
      <div className="relative mx-auto h-60 w-60 rounded-full border-4 border-slate-950" style={{ background: `radial-gradient(circle at 35% 30%, hsl(${[30, 200, 140, 120, 90, 220, 260][lv]} 60% 60%), hsl(${[20, 210, 150, 130, 80, 230, 270][lv]} 55% 24%))` }} aria-label={`${g.name}: ${AGES[lv].n}`} role="img">
        {AGES.slice(1, lv + 1).flatMap((a, k) => Array.from({ length: k === 5 ? 1 : 3 }, (_, i) => <span key={`${k}${i}`} className="absolute text-2xl" style={{ left: `${50 + Math.cos(k * 1.9 + i * 2.1) * (18 + k * 5)}%`, top: `${50 + Math.sin(k * 1.9 + i * 2.1) * (18 + k * 5)}%`, transform: 'translate(-50%,-50%)' }}>{a.e}</span>))}
      </div>
      {nx ? <Bar label={`다음: ${nx.n} (${nx.need})`} value={g.pt - AGES[lv].need} max={nx.need - AGES[lv].need} /> : <Say>마지막 단계까지 왔어요!</Say>}
      <Say>{msg}</Say>
      <div className="grid gap-2 sm:grid-cols-3"><Btn disabled={cool} onClick={() => act('잔잔한 비', 3, 5)}>🌧️ 잔잔한 비 (+3~5)</Btn><Btn disabled={cool} onClick={() => act('햇살', 0, 9)}>☀️ 햇살 (0~+9)</Btn><Btn disabled={cool} onClick={() => act('혜성', -12, 26)}>☄️ 혜성 (−12~+26)</Btn></div>
      <Btn onClick={() => { if (window.confirm('이 세계를 지우고 새로 시작할까요?')) setG({ pt: 0, last: 0, name: '이름 없는 별' }); }}>새 세계</Btn>
    </Shell>
  );
}
