'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { fx } from '@/lib/feedback';
import { logResult, readGame, readResults } from '@/lib/gameStore';
import { SOUNDS, setSound, stopSounds, type SoundId } from '@/lib/mixer';
import { localDateKey, useUserProgress } from '@/hooks/useUserProgress';
import { CONTENTS } from '@/data/contents';
import { Bar, Box, Btn, Row, Say, Shell, Stage, circle, field, nowMs, pick, rnd, seeded, useLater, useSaved, useTick } from './kit';

const dayDiff = (a: string, b: string) => Math.round((new Date(`${b}T12:00`).getTime() - new Date(`${a}T12:00`).getTime()) / 864e5);
const when = (t: number) => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const strs = (l: unknown[]) => l.filter((x): x is string => typeof x === 'string');

/* ============================= 소리·풍경 ============================= */
function Sleep({ onEnd }: { onEnd: () => void }) {
  const [left, setLeft] = useState(0);
  useTick(() => { if (left <= 1) { setLeft(0); onEnd(); } else setLeft(left - 1); }, left ? 1000 : null);
  return <Row><span className="text-sm">자동으로 끄기</span>{[15, 30, 60].map((m) => <Btn key={m} onClick={() => setLeft(m * 60)}>{m}분</Btn>)}{left > 0 && <span className="font-mono text-sm text-amber-300">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}</Row>;
}
export function SoundMixer() {
  const [v, setV] = useState<Record<string, number>>({});
  const [saved, setSaved] = useSaved('mix', { rain: 0, wave: 0, wind: 0, fire: 0, cafe: 0, white: 0, pink: 0, brown: 0 });
  useEffect(() => stopSounds, []);
  const set = (id: SoundId, n: number) => { setSound(id, n / 100); setV((p) => ({ ...p, [id]: n })); };
  const any = Object.values(v).some((n) => n > 0);
  const off = () => { stopSounds(); setV({}); };
  const has = Object.values(saved).some((n) => n > 0);
  return (
    <Shell title="환경음 믹서" hint="슬라이더를 올리면 소리가 나요. 모두 이 자리에서 만들어 내는 소리라 끝없이 이어져요. 너무 크게 오래 듣지는 마세요.">
      <div className="grid gap-3 sm:grid-cols-2">{SOUNDS.filter((s) => !['white', 'pink', 'brown'].includes(s.id)).map((s) => <label key={s.id} className="rounded-xl bg-slate-950/70 p-3 text-sm">{s.icon} {s.name} <span className="float-right font-mono">{v[s.id] ?? 0}</span><input type="range" min="0" max="100" value={v[s.id] ?? 0} onChange={(e) => set(s.id, Number(e.target.value))} className="h-11 w-full accent-amber-400" /></label>)}</div>
      <Row><Btn kind="act" disabled={!any} onClick={off}>모두 끄기</Btn><Btn disabled={!any} onClick={() => { setSaved((p) => ({ ...p, ...Object.fromEntries(Object.keys(p).map((k) => [k, v[k] ?? 0])) })); fx.flip(); }}>이 조합 저장</Btn><Btn disabled={!has} onClick={() => SOUNDS.forEach((s) => set(s.id, saved[s.id]))}>저장한 조합 틀기</Btn></Row>
      <Sleep onEnd={off} />
    </Shell>
  );
}
export function WhiteNoise() {
  const [on, setOn] = useState<SoundId | ''>('');
  const [vol, setVol] = useState(40);
  useEffect(() => stopSounds, []);
  const go = (id: SoundId) => { stopSounds(); if (on === id) return setOn(''); setSound(id, vol / 100); setOn(id); };
  const text = { white: '모든 높이가 고른 소리. 쉬이익', pink: '낮은 소리가 조금 더 큰 소리. 비 오는 느낌', brown: '더 낮고 묵직한 소리. 먼 폭포 같은 느낌' } as Record<string, string>;
  return (
    <Shell title="백색소음" hint="하나를 골라 틀어 두세요. 화면을 떠나면 꺼져요.">
      {SOUNDS.filter((s) => s.id in text).map((s) => <Btn key={s.id} kind={on === s.id ? 'on' : 'sub'} aria-pressed={on === s.id} className="block w-full py-4 text-left" onClick={() => go(s.id)}>{s.icon} <b>{s.name}</b> <span className="text-slate-300">{text[s.id]}</span> {on === s.id && '▶ 재생 중'}</Btn>)}
      <label className="block text-sm">소리 크기 {vol}<input type="range" min="5" max="100" value={vol} onChange={(e) => { const n = Number(e.target.value); setVol(n); if (on) setSound(on, n / 100); }} className="h-11 w-full accent-amber-400" /></label>
      <Sleep onEnd={() => { stopSounds(); setOn(''); }} />
    </Shell>
  );
}
const VIEWS = ['바닷가 저녁', '비 내리는 숲', '눈 내리는 밤', '별이 흐르는 언덕'];
const VIEW_SOUND: SoundId[] = ['wave', 'rain', 'wind', 'fire'];
export function Scenery() {
  const [v, setV] = useState(0);
  const [snd, setSnd] = useState(false);
  useEffect(() => stopSounds, []);
  const play = (i: number, on: boolean) => { stopSounds(); if (on) setSound(VIEW_SOUND[i], 0.4); setSnd(on); setV(i); };
  return (
    <Shell title="자연 풍경 감상" hint="천천히 움직이는 풍경이에요. 숨을 고르며 바라보세요.">
      <Stage w={360} h={240} label={VIEWS[v]} frame={(g) => {
        const t = nowMs() / 1000;
        const c = [['#2b2350', '#ff9b6a'], ['#22443f', '#6f9a86'], ['#0c1330', '#36477f'], ['#07081f', '#2c2560']][v];
        const sky = g.createLinearGradient(0, 0, 0, 170); sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); g.fillStyle = sky; g.fillRect(0, 0, 360, 240);
        if (v === 0) { circle(g, 180, 122, 26, '#ffe0a3'); for (let i = 0; i < 9; i += 1) { g.fillStyle = `hsl(${250 - i * 6} 45% ${40 - i * 2.6}%)`; g.beginPath(); g.moveTo(0, 240); for (let x = 0; x <= 360; x += 6) g.lineTo(x, 130 + i * 12 + Math.sin(x / (26 + i * 4) + t * (0.5 + i * 0.07) + i) * (1 + i * 0.5)); g.lineTo(360, 240); g.fill(); } g.fillStyle = 'rgba(255,220,160,.35)'; for (let i = 0; i < 14; i += 1) g.fillRect(180 - 12 - i + Math.sin(t + i) * 9, 134 + i * 7, 24 + i * 2, 1.6); }
        if (v === 1) { for (let l = 0; l < 3; l += 1) for (let i = 0; i < 12; i += 1) { const x = ((i * 37 + l * 19) % 380) - 10; const b = 160 + l * 32; const h = 80 + ((i * 13) % 40) + l * 20; g.fillStyle = `hsl(155 28% ${32 - l * 9}%)`; g.beginPath(); g.moveTo(x - 17 - l * 5, b); g.lineTo(x + Math.sin(t * 0.6 + i) * 2, b - h); g.lineTo(x + 17 + l * 5, b); g.fill(); g.fillRect(0, b - 1, 360, 90); } g.strokeStyle = 'rgba(220,240,255,.35)'; g.lineWidth = 1; for (let i = 0; i < 70; i += 1) { const y = (i * 67 + t * 320) % 260; const x = (i * 53) % 360; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 11); g.stroke(); } }
        if (v === 2) { circle(g, 285, 50, 17, '#f4f0dc'); g.fillStyle = '#dfe8ff'; g.beginPath(); g.moveTo(0, 240); for (let x = 0; x <= 360; x += 6) g.lineTo(x, 182 + Math.sin(x / 60) * 13); g.lineTo(360, 240); g.fill(); g.fillStyle = '#5b3a2c'; g.fillRect(80, 146, 56, 42); g.fillStyle = '#eef3ff'; g.beginPath(); g.moveTo(70, 149); g.lineTo(108, 116); g.lineTo(146, 149); g.fill(); g.fillStyle = `rgba(255,214,110,${0.8 + Math.sin(t * 2) * 0.12})`; g.fillRect(98, 157, 18, 17); for (let i = 0; i < 90; i += 1) circle(g, ((i * 47 + Math.sin(t * 0.7 + i) * 16) % 360 + 360) % 360, (i * 31 + t * (12 + (i % 5) * 4)) % 245, 0.8 + (i % 3) * 0.7, 'rgba(255,255,255,.85)'); }
        if (v === 3) { for (let i = 0; i < 150; i += 1) { const a = i * 2.4 + t * 0.012; const r = 14 * Math.sqrt(i * 2.4); circle(g, 180 + Math.cos(a) * r * 1.1, 170 + Math.sin(a) * r, 0.5 + (i % 4) * 0.3, `rgba(255,255,240,${0.5 + Math.sin(t * 1.4 + i) * 0.35})`); } const k = t % 9; if (k < 0.8) { g.strokeStyle = `rgba(255,255,255,${1 - k / 0.8})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(80 + k * 190, 30 + k * 60); g.lineTo(50 + k * 190, 20 + k * 60); g.stroke(); } g.fillStyle = '#05060f'; g.beginPath(); g.moveTo(0, 240); for (let x = 0; x <= 360; x += 8) g.lineTo(x, 196 - Math.sin(x / 90) * 16); g.lineTo(360, 240); g.fill(); }
      }} />
      <div className="grid grid-cols-2 gap-2">{VIEWS.map((n, i) => <Btn key={n} kind={v === i ? 'on' : 'sub'} onClick={() => play(i, snd)}>{n}</Btn>)}</div>
      <Btn kind="main" className="w-full" onClick={() => play(v, !snd)}>{snd ? '소리 끄기' : '어울리는 소리 켜기'}</Btn>
    </Shell>
  );
}

/* ============================= 뽑기·도감 ============================= */
const CAPS: [string, string, number][] = [['🧦', '짝 없는 양말', 0], ['📎', '전설의 클립', 0], ['🥄', '숟가락', 0], ['🍬', '녹은 사탕', 0], ['🪨', '그냥 돌', 0], ['🧃', '빈 주스', 0], ['✏️', '몽당연필', 0], ['🎈', '바람 빠진 풍선', 0], ['🦆', '고무 오리', 1], ['🧸', '작은 곰', 1], ['🎲', '굴러온 주사위', 1], ['🪁', '방패연', 1], ['🍄', '노래하는 버섯', 1], ['🐚', '파도 소리 조개', 1], ['🔮', '수정 구슬', 2], ['🎻', '손바닥 바이올린', 2], ['🦄', '유니콘', 2], ['🐉', '포켓 용', 3], ['🌟', '떨어진 별', 3], ['👑', '심심왕의 왕관', 3]];
const RARE: [string, string, number][] = [['흔함', '#c4bbe8', 62], ['희귀', '#4fd8ff', 27], ['영웅', '#b794ff', 9], ['전설', '#ffd23f', 2]];
export function Gacha() {
  const [g, setG] = useSaved('gacha', { got: {} as Record<string, number>, day: '', left: 0, n: 0 });
  const today = localDateKey();
  const left = g.day === today ? g.left : 10;
  const [last, setLast] = useState<(typeof CAPS)[number] | null>(null);
  const [spin, setSpin] = useState(false);
  const later = useLater();
  const kinds = CAPS.filter((c) => g.got[c[1]] > 0).length;
  const go = () => {
    setSpin(true); setLast(null); fx.whoosh();
    later(() => { let r = Math.random() * 100; const lv = Math.max(0, RARE.findIndex((x) => (r -= x[2]) < 0)); const c = pick(CAPS.filter((x) => x[2] === lv)); setG({ got: { ...g.got, [c[1]]: (g.got[c[1]] ?? 0) + 1 }, day: today, left: left - 1, n: g.n + 1 }); setLast(c); setSpin(false); if (lv > 1) fx.gold(); else fx.pop(lv * 5); logResult({ slug: 'gacha-collection', title: '가상 자판기', kind: 'play', text: `${RARE[lv][0]} ${c[1]}` }); }, 700);
  };
  return (
    <Shell title="가상 자판기·뽑기" hint={`하루 열 번 공짜예요. 돈 쓰는 곳은 없어요. 확률: ${RARE.map((r) => `${r[0]} ${r[2]}%`).join(', ')}`} stats={[`오늘 ${left}번 남음`, `도감 ${kinds} / ${CAPS.length}`]}>
      <div className="flex h-40 flex-col items-center justify-center rounded-xl bg-slate-950 text-center">{spin ? <span className="animate-bounce text-6xl">🥚</span> : last ? <div className="animate-card-in"><span className="text-7xl">{last[0]}</span><p className="mt-2 font-bold" style={{ color: RARE[last[2]][1] }}>[{RARE[last[2]][0]}] {last[1]}</p></div> : <span className="text-6xl">🎰</span>}</div>
      <Btn kind="main" className="w-full" disabled={spin || left <= 0} onClick={go}>{left > 0 ? '캡슐 뽑기' : '내일 또 만나요'}</Btn>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">{CAPS.map((c) => { const n = g.got[c[1]] ?? 0; return <div key={c[1]} className="rounded-lg border-2 bg-slate-950 p-2 text-center text-xs" style={{ borderColor: n ? RARE[c[2]][1] : '#2b2650' }}><span className="block text-3xl">{n ? c[0] : '❔'}</span>{n ? `${c[1]} ×${n}` : '???'}</div>; })}</div>
    </Shell>
  );
}

/* ============================= 화분 ============================= */
const GROW = ['🌰', '🌱', '🌿', '🪴', '🌷', '🌳'];
const HOUR = 36e5;
export function PlantPet() {
  const [p, setP] = useSaved('plant', { name: '', born: 0, xp: 0, water: 80, love: 60, at: 0 });
  const [name, setName] = useState('');
  const [now, setNow] = useState(nowMs);
  useTick(() => setNow(nowMs()), 5000);
  const h = p.at ? Math.max(0, (now - p.at) / HOUR) : 0;
  const water = Math.max(0, p.water - h * 2.2);
  const love = Math.max(0, p.love - h * 1.6);
  const alive = Math.min(h, p.water / 2.2);
  const xp = p.xp + alive * 1.4;
  const lv = Math.min(5, Math.floor(Math.sqrt(xp / 9)));
  if (!p.born) return <Shell title="가상 화분 키우기" hint="실제 시간에 따라 자라요. 하루에 한두 번 들러 돌봐 주세요."><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = nowMs(); setP({ name: name.trim().slice(0, 10) || '초록이', born: t, xp: 0, water: 80, love: 60, at: t }); setNow(t); }}><input className={field} value={name} maxLength={10} onChange={(e) => setName(e.target.value)} aria-label="화분 이름" placeholder="화분 이름" /><Btn kind="main" type="submit">심기</Btn></form></Shell>;
  const care = (w: number, l: number, x: number) => { const t = nowMs(); setP({ ...p, xp: xp + x, water: Math.min(100, water + w), love: Math.min(100, love + l), at: t }); setNow(t); fx.pop(5); };
  return (
    <Shell title={`${p.name}`} stats={[`심은 지 ${Math.floor((now - p.born) / 864e5) + 1}일째`, `${lv + 1}단계`]}>
      <div className="flex h-48 items-end justify-center rounded-xl bg-gradient-to-b from-[#7cc6f5] to-[#d9efff] pb-3"><span style={{ fontSize: 50 + lv * 17, filter: water < 15 ? 'grayscale(.8)' : undefined }} role="img" aria-label={`${lv + 1}단계 화분`}>{GROW[lv]}</span></div>
      <Say>{water < 15 ? '목이 말라요!' : love < 20 ? '심심했대요.' : '기분이 좋아 보여요.'}</Say>
      <Bar label="물" value={water} color="#4fd8ff" /><Bar label="애정" value={love} color="#ff6b9d" /><Bar label={lv < 5 ? '다음 단계까지' : '다 자랐어요'} value={lv < 5 ? xp - 9 * lv * lv : 1} max={lv < 5 ? 9 * (2 * lv + 1) : 1} color="#3ddc97" />
      <Row><Btn kind="main" disabled={water > 85} onClick={() => care(35, 2, 3)}>물 주기</Btn><Btn kind="act" disabled={love > 90} onClick={() => care(0, 18, 2)}>말 걸기</Btn><Btn onClick={() => { if (window.confirm('이 화분을 보내고 새로 심을까요?')) { logResult({ slug: 'virtual-plant-pet', title: '가상 화분', kind: 'make', text: `${p.name} ${lv + 1}단계` }); setP({ name: '', born: 0, xp: 0, water: 80, love: 60, at: 0 }); } }}>새 씨앗</Btn></Row>
      <p className="text-xs text-slate-300">물이 마르면 자라기를 멈출 뿐, 죽지는 않아요.</p>
    </Shell>
  );
}

/* ============================= 봇 마을과 함께 ============================= */
const POLL: [string, string, number][] = [['평생 여름', '평생 겨울', 0.46], ['순간이동', '투명인간', 0.63], ['찍먹', '부먹', 0.6], ['민트초코 좋아', '민트초코 싫어', 0.44], ['과거로 가기', '미래로 가기', 0.55], ['새벽형', '올빼미형', 0.34], ['산', '바다', 0.42], ['라면에 밥', '라면만', 0.67], ['고양이', '강아지', 0.48], ['월급 두 배', '휴가 두 배', 0.57]];
const votes = (p: number) => Array.from({ length: 100 }, () => Math.random()).filter((x) => x < p).length;
export function BotPoll() {
  const [log, setLog] = useSaved<number[]>('poll', []);
  const [i, setI] = useState(() => rnd(POLL.length));
  const [mine, setMine] = useState(-1);
  const [n, setN] = useState(0);
  const q = POLL[i];
  const go = (k: number) => { const a = votes(q[2]); setN(a); setMine(k); setLog((l) => [...l, (k ? 100 - a : a) >= 50 ? 1 : 0].slice(-200)); fx.flip(); };
  const pa = Math.round(((n + (mine === 0 ? 1 : 0)) / 101) * 100);
  return (
    <Shell title="봇 마을 밸런스 투표" hint="서버가 없어서 진짜 사람들 대신 가상의 봇 주민 100명이 투표해요." stats={[log.length > 0 && `다수파였던 비율 ${Math.round((log.filter((x) => x === 1).length / log.length) * 100)}%`]}>
      <div className="grid grid-cols-2 gap-3">{[0, 1].map((k) => <button key={k} type="button" disabled={mine >= 0} onClick={() => go(k)} className={`relative min-h-36 overflow-hidden rounded-2xl border-2 p-4 text-lg font-bold ${mine === k ? 'border-amber-400' : 'border-slate-600'} bg-slate-950`}>{mine >= 0 && <span className={`absolute inset-x-0 bottom-0 ${k ? 'bg-sky-600/50' : 'bg-indigo-500/50'}`} style={{ height: `${k ? 100 - pa : pa}%` }} />}<span className="relative">{q[k]}{mine >= 0 && <span className="block text-3xl">{k ? 100 - pa : pa}%</span>}</span></button>)}</div>
      <Say>{mine >= 0 ? ((mine ? 100 - pa : pa) >= 50 ? '봇 주민들과 마음이 통했어요.' : '소수파! 취향이 뚜렷하네요.') : ''}</Say>
      {mine >= 0 && <Btn kind="main" className="w-full" onClick={() => { setI((i + 1 + rnd(POLL.length - 1)) % POLL.length); setMine(-1); }}>다음 투표</Btn>}
    </Shell>
  );
}
const GOALS = ['달까지 종이비행기 날리기', '세상의 양말 짝 맞추기', '구름 1톤 모으기', '하품 릴레이 이어 가기'];
export function SharedGoal() {
  const [g, setG] = useSaved('goal', { lv: 0, n: 0, mine: 0, at: 0 });
  const max = 1000 + g.lv * 500;
  const [t0] = useState(nowMs);
  const idle = () => (g.at ? Math.min(400, Math.floor(((nowMs() - g.at) / 6e4) * 1.2)) : 0);
  const add = (n: number, mine: number) => setG((p) => { const m = 1000 + p.lv * 500; const v = p.n + n; if (v >= m) { fx.success(); logResult({ slug: 'shared-goal-counter', title: '봇 마을 공동 목표', kind: 'play', text: `${GOALS[p.lv % 4]} 달성` }); return { lv: p.lv + 1, n: 0, mine: p.mine + mine, at: nowMs() }; } return { ...p, n: v, mine: p.mine + mine, at: nowMs() }; });
  const [came, setCame] = useState(idle);
  useTick(() => { if (nowMs() - t0 > 1000 && Math.random() < 0.6) add(1 + rnd(3), 0); }, 1500);
  return (
    <Shell title="봇 마을 공동 목표" hint="가상의 봇 주민들과 함께 게이지를 채워요. 내가 없는 동안에도 봇들이 조금씩 모아요." stats={[`${g.lv + 1}번째 목표`, `내가 보탠 것 ${g.mine}`]}>
      <p className="font-display text-center text-2xl text-amber-300">{GOALS[g.lv % 4]}</p>
      <Bar label={`목표 ${max.toLocaleString()}`} value={g.n} max={max} />
      {came > 0 && <Btn className="w-full" onClick={() => { add(came, 0); setCame(0); }}>자리를 비운 동안 봇들이 모은 {came} 더하기</Btn>}
      <Btn kind="main" className="w-full py-6 text-lg" onClick={() => add(5, 5)}>힘 보태기 (+5)</Btn>
    </Shell>
  );
}
const TOWN = Array.from({ length: 14 }, (_, i) => ({ n: '두부,감자,수달,해피,낙지,구름,콩이,보리,망고,포포,탄이,모카,참깨,소금'.split(',')[i], x: 8 + ((i * 29) % 84), y: 12 + ((i * 47) % 74) }));
export function ActivityMap() {
  const [act, setAct] = useState(() => TOWN.map(() => pick(CONTENTS).title));
  const [sel, setSel] = useState(0);
  const { recentLogs } = useUserProgress();
  useTick(() => { const k = rnd(TOWN.length); setAct((a) => a.map((v, i) => (i === k ? pick(CONTENTS).title : v))); }, 2200);
  const link = CONTENTS.find((c) => c.title === act[sel]);
  return (
    <Shell title="봇 마을 활동 지도" hint="다른 방문자 정보를 모으지 않아요. 지도 위 점은 모두 가상의 봇 주민이고, 가운데 노란 점이 나예요.">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[radial-gradient(circle_at_30%_40%,#24563f_0_22%,transparent_23%),radial-gradient(circle_at_72%_62%,#24563f_0_26%,transparent_27%),#17324f]">
        {TOWN.map((t, i) => <button key={t.n} type="button" onClick={() => setSel(i)} aria-label={`${t.n}: ${act[i]}`} className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${t.x}%`, top: `${t.y}%` }}><span className={`h-4 w-4 rounded-full border-2 border-white ${sel === i ? 'scale-150 bg-sky-400' : 'bg-emerald-400'}`} /></button>)}
        <span className="absolute top-1/2 left-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400" />
      </div>
      <Box><b>{TOWN[sel].n}</b> 주민은 지금 <b className="text-amber-300">{act[sel]}</b> 하는 중{link && <Link className="ml-2 inline-flex min-h-11 items-center underline" href={`/play/${link.slug}`}>따라 하기</Link>}</Box>
      <Box>내가 최근에 한 것: {recentLogs.filter((l) => l.slug !== 'live-activity-map').slice(0, 3).map((l) => l.title).join(', ') || '아직 없어요'}</Box>
    </Shell>
  );
}
const RANKED: [string, string, number, number, boolean][] = [['number-shape-merge', '숫자 합치기', 600, 5200, false], ['reaction-test', '반응속도 (ms)', 230, 420, true], ['obstacle-dodger', '장애물 피하기', 90, 520, false], ['snake', '길어지는 뱀', 5, 38, false], ['whack-a-mole', '두더지 잡기', 10, 33, false], ['tower-stack', '탑 쌓기', 6, 26, false], ['memory-sequence-test', '기억력 테스트', 4, 13, false], ['schulte-25', '1부터 25까지 (초)', 18, 48, true]];
export function WeeklyRank() {
  const { recentLogs } = useUserProgress();
  const [k, setK] = useState(0);
  const [slug, name, lo, hi, low] = RANKED[k];
  const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0, 0, 0, 0);
  const week = localDateKey(d);
  const r = seeded(`${week}${slug}`);
  const mine = slug === 'reaction-test' ? (recentLogs.find((l) => l.slug === slug && new Date(l.playedAt) >= d)?.bestScore ?? null) : readResults().filter((x) => x.slug === slug && x.at >= d.getTime() && typeof x.score === 'number').map((x) => x.score as number).reduce<number | null>((b, x) => (b === null || (low ? x < b : x > b) ? x : b), null);
  const rows = [...'두부,감자,수달,해피,낙지,구름,콩이,보리,망고'.split(',').map((n) => ({ n: `봇 ${n}`, v: Math.round(lo + r() * r() * (hi - lo) + (low ? (hi - lo) * 0.2 : 0)), me: false })), ...(mine !== null ? [{ n: '나', v: mine, me: true }] : [])].sort((a, b) => (low ? a.v - b.v : b.v - a.v));
  return (
    <Shell title="주간 미니게임 랭킹" hint="상대는 매주 월요일에 새로 뽑히는 봇 아홉이에요. 이번 주에 낸 내 최고 점수로 겨뤄요." stats={[`${week} 주`]}>
      <select className={field} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="게임 고르기">{RANKED.map((x, i) => <option key={x[0]} value={i}>{x[1]}</option>)}</select>
      <ol className="space-y-1.5">{rows.map((x, i) => <li key={x.n} className={`flex justify-between rounded-lg px-4 py-2.5 text-sm ${x.me ? 'bg-amber-400 font-bold text-slate-950' : 'bg-slate-950/70'}`}><span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}위`} {x.n}</span><span className="font-mono">{x.v.toLocaleString()}</span></li>)}</ol>
      {mine === null && <Say>이번 주 기록이 아직 없어요.</Say>}
      <Link href={`/play/${slug}`} className="pop-btn flex min-h-11 items-center justify-center rounded-xl bg-amber-400 px-4 font-bold text-slate-950">{name} 하러 가기</Link>
    </Shell>
  );
}

/* ============================= 글로 남기기 ============================= */
interface Letter { t: string; open: string; made: string; read?: boolean }
export function TimeCapsule() {
  const [l, setL] = useSaved<Letter[]>('capsules', []);
  const good = l.filter((x) => x && typeof x.t === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.open));
  const [t, setT] = useState('');
  const today = localDateKey();
  const plus = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return localDateKey(d); };
  const [open, setOpen] = useState(plus(7));
  return (
    <Shell title="타임캡슐 편지" hint="정한 날이 되어야 열려요. 이 기기에만 저장되니, 중요한 편지는 '나의 기록'에서 백업해 두세요." stats={[good.length > 0 && `묻어 둔 편지 ${good.length}통`]}>
      <textarea className={`${field} min-h-36`} maxLength={3000} value={t} onChange={(e) => setT(e.target.value)} aria-label="편지" placeholder="미래의 나에게…" />
      <Row>{([['내일', 1], ['일주일', 7], ['한 달', 30], ['1년', 365]] as [string, number][]).map(([n, d]) => <Btn key={n} kind={open === plus(d) ? 'on' : 'sub'} onClick={() => setOpen(plus(d))}>{n}</Btn>)}<input type="date" min={plus(1)} value={open} onChange={(e) => setOpen(e.target.value)} aria-label="열리는 날" className="min-h-11 rounded-xl border-2 border-slate-600 bg-slate-950 px-2" /></Row>
      <Btn kind="main" className="w-full" disabled={!t.trim() || open <= today} onClick={() => { setL([...good, { t: t.trim(), open, made: today }].slice(-50)); setT(''); fx.gold(); logResult({ slug: 'time-capsule-letter', title: '타임캡슐 편지', kind: 'make', text: `${open}에 열릴 편지` }); }}>묻기</Btn>
      {good.map((x, i) => <Box key={i}>{x.open <= today ? <><p className="mb-2 text-xs text-amber-300">{x.made}의 내가 보냄</p><p className="whitespace-pre-line">{x.t}</p></> : <p>🔒 {x.open}에 열려요 ({dayDiff(today, x.open)}일 남음)</p>}<button type="button" className="mt-1 min-h-11 text-xs underline" onClick={() => { if (window.confirm('이 편지를 지울까요?')) setL(good.filter((y) => y !== x)); }}>지우기</button></Box>)}
    </Shell>
  );
}
const TOPIC = ['오늘 가장 오래 바라본 것', '최근에 웃은 이유', '냄새로 기억나는 장소', '내일의 나에게 부탁할 것', '요즘 자주 듣는 소리', '버리지 못하는 물건', '오늘 고마웠던 사람', '갑자기 떠오른 옛날 일', '지금 창밖에 보이는 것', '요즘 나를 귀찮게 하는 것', '먹고 싶은 것과 그 이유', '오늘 하루에 제목을 붙인다면'];
export function RandomDiary() {
  const [l, setL] = useSaved<{ q: string; a: string; at: number }[]>('diary', []);
  const good = l.filter((x) => x && typeof x.q === 'string' && typeof x.a === 'string' && typeof x.at === 'number');
  const [q, setQ] = useState(() => pick(TOPIC));
  const [t, setT] = useState('');
  return (
    <Shell title="랜덤 일기" hint="주제를 하나 받아 한 줄만 적어요. 이 기기에만 저장돼요." stats={[good.length > 0 && `${good.length}줄`]}>
      <Box className="flex items-center justify-between gap-2"><b className="text-base text-amber-300">{q}</b><Btn onClick={() => setQ(pick(TOPIC.filter((x) => x !== q)))}>다른 주제</Btn></Box>
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; setL([{ q, a: t.trim(), at: nowMs() }, ...good].slice(0, 500)); setT(''); setQ(pick(TOPIC.filter((x) => x !== q))); fx.flip(); logResult({ slug: 'random-diary', title: '랜덤 일기', kind: 'make', text: q }); }}><textarea className={`${field} min-h-20`} maxLength={500} value={t} onChange={(e) => setT(e.target.value)} aria-label={q} /><Btn kind="main" type="submit" className="w-full">남기기</Btn></form>
      <ul className="space-y-2">{good.slice(0, 50).map((x) => <li key={x.at} className="rounded-xl bg-slate-950/70 p-3 text-sm"><p className="text-xs text-slate-300">{when(x.at)} · {x.q}</p><p className="whitespace-pre-line">{x.a}</p><button type="button" className="min-h-11 text-xs underline" onClick={() => setL(good.filter((y) => y !== x))}>지우기</button></li>)}</ul>
    </Shell>
  );
}
const TASTE = ['음식', '노래', '장소', '냄새', '색', '계절', '말', '기타'];
export function Taste() {
  const [l, setL] = useSaved<string[][]>('taste', []);
  const good = l.filter((x) => Array.isArray(x) && x.length === 2 && x.every((y) => typeof y === 'string'));
  const [k, setK] = useState(TASTE[0]);
  const [t, setT] = useState('');
  return (
    <Shell title="취향 수집" hint="좋아하는 것을 하나씩 모아 보세요." stats={[`${good.length}개`]}>
      <Row>{TASTE.map((x) => <Btn key={x} kind={k === x ? 'on' : 'sub'} onClick={() => setK(x)}>{x} {good.filter((y) => y[0] === x).length || ''}</Btn>)}</Row>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = t.trim(); if (v && !good.some((x) => x[0] === k && x[1] === v)) { setL([[k, v], ...good].slice(0, 300)); fx.pop(4); logResult({ slug: 'taste-collection', title: '취향 수집', kind: 'make', text: `${k}: ${v}` }); } setT(''); }}><input className={field} maxLength={40} value={t} onChange={(e) => setT(e.target.value)} aria-label={`좋아하는 ${k}`} placeholder={`좋아하는 ${k}`} /><Btn kind="main" type="submit">담기</Btn></form>
      <Row>{good.filter((x) => x[0] === k).map((x) => <Btn key={x[1]} aria-label={`${x[1]} 빼기`} onClick={() => setL(good.filter((y) => y !== x))}>{x[1]} ✕</Btn>)}</Row>
      {good.length >= 10 && <Box>가장 많이 모은 분야는 <b>{[...TASTE].sort((a, b) => good.filter((x) => x[0] === b).length - good.filter((x) => x[0] === a).length)[0]}</b>이에요.</Box>}
    </Shell>
  );
}

/* ============================= 돌아보기 ============================= */
export function MyStats() {
  const { recentLogs, visitedCategories, favorites } = useUserProgress();
  const [res] = useState(readResults);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return localDateKey(d); });
  const per = days.map((d) => res.filter((r) => localDateKey(new Date(r.at)) === d).length);
  const top = [...recentLogs].sort((a, b) => b.count - a.count).slice(0, 5);
  const m = Math.max(1, ...per);
  return (
    <Shell title="나의 활동 통계" stats={[`해 본 콘텐츠 ${recentLogs.length} / ${CONTENTS.length}`, `카테고리 ${visitedCategories.length}`, `즐겨찾기 ${favorites.length}`]}>
      <div><p className="mb-2 text-sm font-semibold">지난 7일 동안 남긴 결과</p><div className="flex h-36 items-end gap-2" role="img" aria-label={days.map((d, i) => `${d} ${per[i]}개`).join(', ')}>{days.map((d, i) => <div key={d} className="flex flex-1 flex-col items-center gap-1 text-xs"><span>{per[i]}</span><span className="w-full rounded-t bg-amber-400" style={{ height: `${(per[i] / m) * 90 + 2}px` }} /><span className="text-slate-300">{Number(d.slice(8))}일</span></div>)}</div></div>
      {top.length ? <div className="space-y-3"><p className="text-sm font-semibold">가장 많이 한 것</p>{top.map((l) => <Bar key={l.slug} label={l.title} value={l.count} max={top[0].count} />)}</div> : <Say>아직 기록이 없어요. 하나만 해 보고 다시 오세요.</Say>}
    </Shell>
  );
}
export function ChoicePattern() {
  const [picks] = useState(() => strs(readGame<string[]>('balance-picks', [])));
  const [poll] = useState(() => readGame<number[]>('poll', []));
  const a = picks.filter((x) => x === 'A').length;
  const flips = picks.filter((x, i) => i && x !== picks[i - 1]).length;
  const major = poll.filter((x) => x === 1).length;
  return (
    <Shell title="나의 선택 패턴" hint="밸런스 게임과 봇 마을 투표에서 고른 것을 모아 봐요. 우연도 섞여 있으니 재미로만 보세요." stats={[`모인 선택 ${picks.length + poll.length}개`]}>
      {picks.length + poll.length === 0 ? <Say>아직 고른 것이 없어요.</Say> : (
        <div className="space-y-4">
          {picks.length > 0 && <><Bar label="첫 번째(A)를 고른 비율 %" value={(a / picks.length) * 100} /><Bar label="앞과 다른 쪽으로 옮겨 간 비율 %" value={picks.length > 1 ? (flips / (picks.length - 1)) * 100 : 0} color="#4fd8ff" /></>}
          {poll.length > 0 && <Bar label="다수파였던 비율 %" value={(major / poll.length) * 100} color="#3ddc97" />}
          <Box>{picks.length < 10 ? '선택이 열 개쯤 모이면 한 줄 평이 나와요.' : flips / picks.length > 0.6 ? '번갈아 고르는 편이에요. 한쪽에 머무르지 않네요.' : a / picks.length > 0.65 ? '먼저 본 쪽에 마음이 가는 편이에요.' : a / picks.length < 0.35 ? '끝까지 보고 두 번째를 고르는 편이에요.' : '한쪽으로 치우치지 않아요.'}</Box>
        </div>
      )}
      <Row><Link className="pop-btn inline-flex min-h-11 items-center rounded-xl bg-amber-400 px-4 text-sm font-bold text-slate-950" href="/play/extreme-balance">밸런스 게임 하기</Link><Link className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-600 px-4 text-sm" href="/play/live-balance-poll">봇 마을 투표 하기</Link></Row>
    </Shell>
  );
}
function Archive({ title, hint, test }: { title: string; hint: string; test: boolean }) {
  const [all] = useState(readResults);
  const [f, setF] = useState('');
  const list = all.filter((r) => (test ? r.kind === 'test' : true) && (!f || r.title === f));
  const names = [...new Set(all.filter((r) => !test || r.kind === 'test').map((r) => r.title))];
  return (
    <Shell title={title} hint={hint} stats={[`${list.length}개`]}>
      {names.length > 1 && <select className={field} value={f} onChange={(e) => setF(e.target.value)} aria-label="활동 고르기"><option value="">전체</option>{names.map((n) => <option key={n}>{n}</option>)}</select>}
      {list.length ? <ul className={test ? 'grid gap-3 sm:grid-cols-2' : 'space-y-1.5'}>{list.slice(0, 100).map((r, i) => <li key={i} className={test ? 'rounded-2xl border-2 border-indigo-400 bg-slate-950 p-4 text-center' : 'flex justify-between gap-3 rounded-lg bg-slate-950/70 px-3 py-2 text-sm'}><span><Link href={`/play/${r.slug}`} className="underline">{r.title}</Link>{test ? <b className="mt-1 block text-lg text-amber-300">{r.text}</b> : <span className="ml-2">{r.text}</span>}</span><span className="shrink-0 text-xs text-slate-300">{when(r.at)}</span></li>)}</ul> : <Say>아직 비어 있어요.</Say>}
      {test && <Row>{([['quirky-personality-test', '엉뚱 성향'], ['find-my-color', '내 색깔'], ['laziness-index', '게으름 지수'], ['chemistry-match-test', '궁합']]).map(([s, n]) => <Link key={s} href={`/play/${s}`} className="inline-flex min-h-11 items-center rounded-xl border-2 border-slate-600 px-4 text-sm">{n} 하러 가기</Link>)}</Row>}
    </Shell>
  );
}
export const ResultLog = () => <Archive test={false} title="활동별 결과 기록" hint="최근 200개까지 모아 보여 줘요." />;
export const TestArchive = () => <Archive test title="성향 테스트 결과 모음" hint="해 본 테스트의 결과 카드예요." />;

/* ============================= 오래 하기 ============================= */
export function StreakMissions() {
  const [s, setS] = useSaved('streak', { days: [] as string[], best: 0 });
  const today = localDateKey();
  const r = seeded(`mission${today}`);
  const m = CONTENTS.filter((c) => c.category !== '봇 대결·카드')[Math.floor(r() * CONTENTS.filter((c) => c.category !== '봇 대결·카드').length)];
  const { recentLogs } = useUserProgress();
  const did = recentLogs.some((l) => l.slug === m.slug && localDateKey(new Date(l.playedAt)) === today);
  const days = [...new Set(strs(s.days))].sort();
  const run = (() => { let n = 0; let d = days.includes(today) ? today : ''; if (!d) { const y = new Date(); y.setDate(y.getDate() - 1); d = localDateKey(y); } while (days.includes(d)) { n += 1; const x = new Date(`${d}T12:00`); x.setDate(x.getDate() - 1); d = localDateKey(x); } return n; })();
  const done = days.includes(today);
  return (
    <Shell title="연속 미션" hint="날마다 다른 콘텐츠 하나가 미션으로 나와요. 하루 쉬어도 괜찮아요. 최고 기록은 남아요." stats={[`연속 ${run}일`, `최고 ${Math.max(s.best, run)}일`, `모두 ${days.length}일`]}>
      <Box className="text-center"><p className="text-slate-300">오늘의 미션</p><p className="my-2 text-xl font-bold text-amber-300">{m.title}</p><Link href={`/play/${m.slug}`} className="inline-flex min-h-11 items-center underline">하러 가기</Link></Box>
      <Btn kind="main" className="w-full" disabled={!did || done} onClick={() => { setS({ days: [...days, today].slice(-400), best: Math.max(s.best, run + 1) }); fx.success(); logResult({ slug: 'streak-missions', title: '연속 미션', kind: 'play', text: `${run + 1}일째` }); }}>{done ? '오늘 도장을 찍었어요' : did ? '도장 찍기' : '미션을 하고 오면 도장을 찍을 수 있어요'}</Btn>
      <div className="grid grid-cols-7 gap-1.5">{Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 27 + i); const k = localDateKey(d); return <span key={k} className={`flex aspect-square items-center justify-center rounded-lg text-xs ${days.includes(k) ? 'bg-amber-400 font-bold text-slate-950' : 'bg-slate-950 text-slate-300'}`}>{d.getDate()}</span>; })}</div>
    </Shell>
  );
}
export function Collections() {
  const { recentLogs } = useUserProgress();
  const [n] = useState(() => ({ gacha: Object.values(readGame('gacha', { got: {} as Record<string, number> }).got).filter((x) => x > 0).length, alch: Math.max(5, readGame<string[]>('alchemy', []).length), land: readGame<string[]>('countries', []).length, nono: readGame<string[]>('nonogram', []).length, tests: new Set(readResults().filter((r) => r.kind === 'test').map((r) => r.slug)).size }));
  const rows: [string, string, number, number][] = [['gacha-collection', '자판기 도감', n.gacha, CAPS.length], ['element-alchemy-sandbox', '재료 도감', n.alch, 40], ['random-country-explorer', '여권 도장', n.land, 16], ['logic-grid-puzzle', '네모 그림', n.nono, 7], ['personality-result-archive', '성향 카드', n.tests, 4], ['my-activity-stats', '해 본 콘텐츠', recentLogs.length, CONTENTS.length]];
  const pct = Math.round((rows.reduce((s, r) => s + Math.min(1, r[2] / r[3]), 0) / rows.length) * 100);
  return (
    <Shell title="컬렉션 완성" hint="여기저기 흩어진 수집품을 한눈에 모았어요." stats={[`전체 ${pct}%`]}>
      <p className="font-display text-center text-6xl text-amber-300">{pct}%</p>
      <ul className="space-y-4">{rows.map(([s, t, a, b]) => <li key={s}><Bar label={`${t} (모두 ${b})`} value={Math.min(a, b)} max={b} /><Link href={`/play/${s}`} className="inline-flex min-h-11 items-center text-sm underline">{a >= b ? '완성! 구경하기' : '채우러 가기'}</Link></li>)}</ul>
    </Shell>
  );
}
const FORM = [['🥚', '알'], ['🐣', '아기 새'], ['🐥', '병아리'], ['🐤', '용감한 새'], ['🦜', '재주꾼 앵무'], ['🦚', '전설의 공작']];
export function CharacterGrowth() {
  const { recentLogs, visitedCategories } = useUserProgress();
  const [res] = useState(readResults);
  const [name, setName] = useSaved('buddy', '심심이');
  const plays = recentLogs.reduce((s, l) => s + l.count, 0);
  const xp = plays * 5 + recentLogs.length * 10 + visitedCategories.length * 20;
  const lv = Math.floor(Math.sqrt(xp / 20)) + 1;
  const f = FORM[Math.min(5, Math.floor((lv - 1) / 3))];
  const stat = (k: string) => res.filter((r) => r.kind === k).length;
  const [say, setSay] = useState('');
  return (
    <Shell title="가상 캐릭터 성장" hint="이 사이트에서 무엇이든 하면 함께 자라요. 여러 가지를 해 볼수록 빨리 커요." stats={[`레벨 ${lv}`, f[1]]}>
      <button type="button" aria-label="쓰다듬기" onClick={() => { setSay(pick(['오늘은 뭐 할까?', '나 조금 컸지?', '안 해 본 거 하러 가자!', '심심하면 불러 줘.', '아까 그거 재밌었어.'])); fx.boing(); }} className="mx-auto block text-8xl transition active:scale-90">{f[0]}</button>
      <input value={name} maxLength={10} onChange={(e) => setName(e.target.value)} aria-label="캐릭터 이름" className="w-full bg-transparent text-center text-lg font-bold" />
      <Say>{say}</Say>
      <Bar label={`경험치 (다음 레벨 ${20 * lv * lv})`} value={xp - 20 * (lv - 1) ** 2} max={20 * (2 * lv - 1)} />
      <div className="grid gap-3 sm:grid-cols-3"><Bar label="승부력 (게임)" value={stat('play')} max={100} color="#ff6b9d" /><Bar label="창의력 (만들기)" value={stat('make')} max={50} color="#3ddc97" /><Bar label="자기 이해 (테스트)" value={stat('test')} max={20} color="#b794ff" /></div>
    </Shell>
  );
}

/* ============================= 장편 이야기 ============================= */
interface Node { t: string; c?: [string, string, string?][]; end?: string } // 고르기: 글, 다음 장면, 얻거나(+) 필요한(?) 물건
const STORY: Record<string, Node> = {
  start: { t: '비 오는 밤, 낯선 역에 내렸다. 역 이름은 "심심역". 막차는 떠났고, 역무실에 불이 켜져 있다.', c: [['역무실 문을 두드린다', 'office'], ['우산을 주워 밖으로 나간다', 'street', '+우산'], ['대합실 의자에 앉아 기다린다', 'bench']] },
  office: { t: '역무원은 고양이였다. "표가 없으시네요. 여기선 이야기 하나가 표 한 장입니다." 책상 위에는 오래된 회중시계가 있다.', c: [['웃긴 이야기를 들려준다', 'laugh', '+표'], ['시계에 대해 묻는다', 'watch'], ['그냥 나간다', 'street']] },
  laugh: { t: '고양이가 배를 잡고 웃더니 은빛 표를 내밀었다. "새벽 세 시, 4번 승강장입니다. 이 역에는 승강장이 세 개뿐이지만요."', c: [['승강장을 찾아 나선다', 'platform'], ['마을을 먼저 둘러본다', 'street']] },
  watch: { t: '"거꾸로 가는 시계예요. 가져가셔도 되지만, 잃어버린 시간을 떠올리게 될 겁니다."', c: [['시계를 받는다', 'street', '+시계'], ['사양하고 이야기를 들려준다', 'laugh', '+표']] },
  bench: { t: '옆자리에 앉은 노인이 말을 건다. "나는 서른 해째 기차를 기다린다네. 정확히 뭘 기다리는지는 잊었지만."', c: [['함께 떠올려 보자고 한다', 'oldman'], ['인사하고 일어난다', 'street']] },
  oldman: { t: '노인은 한참 생각하다 웃었다. "그래, 편지! 누이에게 부칠 편지였어." 젖은 봉투를 내게 맡긴다.', c: [['편지를 받는다', 'street', '+편지'], ['함께 우체국을 찾는다', 'post', '+편지']] },
  street: { t: '거리에는 가게 세 곳만 불이 켜져 있다. 우체국, 빵집, 그리고 간판 없는 가게.', c: [['우체국', 'post'], ['빵집', 'bakery'], ['간판 없는 가게', 'shop'], ['역으로 돌아간다', 'platform']] },
  post: { t: '우체국 창구에는 "받는 이가 잊힌 편지"가 산처럼 쌓여 있다. 직원이 묻는다. "부칠 것이 있나요?"', c: [['편지를 부친다', 'sent', '?편지'], ['편지 정리를 돕는다', 'sort'], ['나간다', 'street']] },
  sent: { t: '도장이 찍히는 순간 거리의 가로등이 하나 더 켜졌다. 직원이 말한다. "누이분께서도 매일 물으러 오셨어요."', c: [['역으로 가서 노인에게 알린다', 'reunion'], ['거리로 나간다', 'street']] },
  reunion: { t: '노인은 모자를 벗고 한참 서 있더니 기차표를 꺼냈다. "자네가 쓰게. 난 이제 걸어갈 수 있으니."', c: [['표를 받고 승강장으로', 'platform', '+표'], ['노인과 함께 걷는다', 'endWalk']] },
  sort: { t: '편지 더미에서 내 이름이 적힌 봉투를 찾았다. 보낸 사람은 어린 시절의 나.', c: [['열어 본다', 'child'], ['주머니에 넣는다', 'street', '+옛편지']] },
  child: { t: '"어른이 된 나에게. 아직도 심심해? 심심하면 같이 놀자." 삐뚤빼뚤한 글씨 아래 지도가 그려져 있다. 간판 없는 가게다.', c: [['지도를 따라간다', 'shop', '+지도'], ['조용히 접어 품에 넣는다', 'street', '+지도']] },
  bakery: { t: '빵집 주인은 새벽 반죽을 치대고 있다. "비 오는 날엔 손이 모자라요. 도와주면 갓 구운 빵을 드리죠."', c: [['반죽을 돕는다', 'bread', '+빵'], ['길을 묻는다', 'street']] },
  bread: { t: '따끈한 빵에서 김이 오른다. 주인이 속삭인다. "4번 승강장은 배고픈 문지기가 지켜요."', c: [['승강장으로 간다', 'platform'], ['거리로 나간다', 'street']] },
  shop: { t: '간판 없는 가게에는 문 하나만 덩그러니 있다. 문에는 열쇠 구멍 대신 시계 모양 홈과 지도 모양 홈이 있다.', c: [['시계를 끼운다', 'back', '?시계'], ['지도를 끼운다', 'play', '?지도'], ['돌아선다', 'street']] },
  back: { t: '문이 열리자 놓친 막차가 거꾸로 들어왔다. 타면 오늘 저녁으로 돌아갈 수 있다. 다만 이 마을의 기억은 사라진다.', c: [['탄다', 'endBack'], ['문을 닫는다', 'street']] },
  play: { t: '문 너머는 어릴 적 놀이터다. 그네가 혼자 흔들린다. 어린 내가 손을 내민다. "한 판만 하고 가."', c: [['손을 잡는다', 'endPlay'], ['고맙다고 말하고 돌아온다', 'platform']] },
  platform: { t: '새벽 세 시. 3번 승강장 끝, 없던 계단 아래에 4번 승강장이 있다. 커다란 곰 문지기가 길을 막는다.', c: [['표를 보여 준다', 'train', '?표'], ['빵을 나눠 준다', 'bear', '?빵'], ['우산을 씌워 준다', 'bear', '?우산'], ['마을로 돌아간다', 'street']] },
  bear: { t: '곰의 눈이 부드러워졌다. "아무도 나한테 그런 걸 해 준 적이 없는데." 곰이 비켜서며 표를 하나 떼어 준다.', c: [['기차에 탄다', 'train', '+표'], ['곰 옆에서 아침을 기다린다', 'endBear']] },
  train: { t: '기차 안은 밝고 조용하다. 안내 방송이 나온다. "이 열차는 원하는 곳까지 갑니다. 어디로 모실까요?"', c: [['집으로', 'endHome'], ['가 본 적 없는 곳으로', 'endFar'], ['다시 심심역으로', 'endLoop']] },
  endWalk: { t: '비가 그쳤다. 노인과 나는 말없이 새벽길을 걸었다. 심심함은 어느새 어딘가에 두고 온 뒤였다.', end: '함께 걷는 결말' },
  endBack: { t: '저녁 여섯 시, 나는 늘 타던 열차에 앉아 있다. 이유 없이 주머니에서 젖은 나뭇잎 하나가 나왔다.', end: '되돌린 결말' },
  endPlay: { t: '한 판은 열 판이 되고, 해가 떴다. 눈을 떠 보니 내 방. 손바닥에 그네의 녹이 묻어 있다.', end: '놀이터 결말' },
  endBear: { t: '곰과 나란히 앉아 해가 뜨는 것을 보았다. 아침이 되자 4번 승강장은 꽃밭이 되어 있었다.', end: '문지기의 친구 결말' },
  endHome: { t: '문이 열리자 익숙한 골목 냄새가 났다. 불을 켜고, 오늘 이야기를 첫 줄부터 적기 시작했다.', end: '집으로 가는 결말' },
  endFar: { t: '창밖으로 이름 모를 바다가 펼쳐졌다. 옆자리에는 아직 아무것도 적히지 않은 지도가 놓여 있었다.', end: '새 지도의 결말' },
  endLoop: { t: '"그럴 줄 알았어요." 고양이 역무원이 모자를 건넨다. 오늘부터 심심역의 역무원은 둘이다.', end: '역무원 결말' },
};
const ENDS = Object.values(STORY).filter((n) => n.end).length;
export function LongStory() {
  const [s, setS] = useSaved('story', { at: 'start', bag: [] as string[], ends: [] as string[], steps: 0 });
  const n = STORY[s.at] ?? STORY.start;
  const bag = strs(s.bag); const ends = strs(s.ends);
  return (
    <Shell title="심심역의 밤" hint="선택과 가진 물건에 따라 갈라지는 이야기예요. 닫아도 읽던 곳부터 이어져요." stats={[`찾은 결말 ${ends.length} / ${ENDS}`, bag.length > 0 && `가방: ${bag.join(', ')}`]}>
      <p key={s.at} className="animate-card-in min-h-32 rounded-xl bg-slate-950/70 p-5 text-base leading-loose">{n.t}</p>
      {n.end ? <><Say>{n.end}</Say><Btn kind="main" className="w-full" onClick={() => setS({ at: 'start', bag: [], ends, steps: 0 })}>처음부터 다른 길로</Btn></> : (
        <div className="space-y-2">{n.c?.map(([t, to, item]) => { const need = item?.[0] === '?' ? item.slice(1) : ''; const lock = need !== '' && !bag.includes(need); return <Btn key={t} className="w-full text-left" disabled={lock} onClick={() => { const gain = item?.[0] === '+' ? item.slice(1) : ''; const e = STORY[to].end; setS({ at: to, bag: gain && !bag.includes(gain) ? [...bag, gain] : bag, ends: e && !ends.includes(e) ? [...ends, e] : ends, steps: s.steps + 1 }); fx.flip(); if (e) { fx.gold(); logResult({ slug: 'long-interactive-story', title: '심심역의 밤', kind: 'play', text: e }); } }}>{t}{lock && ` (${need} 필요)`}</Btn>; })}</div>
      )}
      {s.at !== 'start' && !n.end && <Btn className="border-transparent text-slate-300" onClick={() => { if (window.confirm('처음부터 다시 읽을까요? 찾은 결말은 남아요.')) setS({ at: 'start', bag: [], ends, steps: 0 }); }}>처음부터 읽기</Btn>}
    </Shell>
  );
}
