'use client';

import React, { useRef, useState } from 'react';
import { fx } from '@/lib/feedback';
import { logResult } from '@/lib/gameStore';
import { Bar, Box, Btn, Row, Say, Shell, download, field, pick, rnd, useSaved } from './kit';
import { arrowKey } from '@/lib/keys';

/** 화면의 SVG를 PNG로 저장 */
function svgPng(id: string, name: string, size: number) {
  const el = document.getElementById(id);
  if (!el) return;
  const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')?.drawImage(img, 0, 0, size, size); download(name, c.toDataURL('image/png')); };
  const copy = el.cloneNode(true) as SVGElement;
  copy.setAttribute('width', String(size)); copy.setAttribute('height', String(size)); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
}

/* ----------------------------- 픽셀아트 ----------------------------- */
const PAL = ['#0f0c24', '#ffffff', '#e0405a', '#ff9b4a', '#ffd23f', '#3ddc97', '#1f7a53', '#4fd8ff', '#3558c9', '#b794ff', '#ff9bbf', '#8a5a35'];
export function PixelArt() {
  const N = 16;
  const [px, setPx] = useSaved<string[]>('pixel', Array(N * N).fill(''));
  const g = Array.from({ length: N * N }, (_, i) => (PAL.includes(px[i]) ? px[i] : ''));
  const [color, setColor] = useState(PAL[2]);
  const [fill, setFill] = useState(false);
  const [undo, setUndo] = useState<string[][]>([]);
  const drag = useRef(false);
  const keep = () => setUndo((u) => [...u, g].slice(-30));
  const paint = (i: number) => {
    if (!fill) return setPx(g.map((v, k) => (k === i ? color : v)));
    const from = g[i]; if (from === color) return;
    const n = [...g]; const q = [i];
    while (q.length) { const k = q.pop() as number; if (n[k] !== from) continue; n[k] = color; if (k % N) q.push(k - 1); if (k % N < N - 1) q.push(k + 1); if (k >= N) q.push(k - N); if (k < N * (N - 1)) q.push(k + N); }
    setPx(n);
  };
  const at = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); const x = Math.floor(((e.clientX - r.left) / r.width) * N); const y = Math.floor(((e.clientY - r.top) / r.height) * N); return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1; };
  const [cur, setCur] = useState(-1);
  const save = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const k = c.getContext('2d'); if (!k) return; g.forEach((v, i) => { if (v) { k.fillStyle = v; k.fillRect((i % N) * 32, Math.floor(i / N) * 32, 32, 32); } }); download('픽셀아트.png', c.toDataURL('image/png')); logResult({ slug: 'pixel-art-editor', title: '픽셀아트', kind: 'make', text: `${g.filter(Boolean).length}칸 그림` }); };
  return (
    <Shell title="픽셀아트 에디터" hint="눌러서 끌면 이어 그려져요. 키보드는 판을 고른 뒤 화살표나 WASD로 옮기고 스페이스로 칠해요. 저절로 저장돼요.">
      <div tabIndex={0} role="application" aria-label={`16×16 그림판${cur >= 0 ? `, ${Math.floor(cur / N) + 1}행 ${(cur % N) + 1}열` : ''}`} className="mx-auto grid aspect-square w-full max-w-sm touch-none cursor-crosshair overflow-hidden rounded-lg bg-[repeating-conic-gradient(#d9d3ee_0_25%,#fff_0_50%)] bg-[length:12.5%_12.5%]" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}
        onPointerDown={(e) => { const i = at(e); if (i < 0) return; keep(); drag.current = !fill; paint(i); }} onPointerMove={(e) => { if (!drag.current || !e.buttons) return; const i = at(e); if (i >= 0 && g[i] !== color) paint(i); }} onPointerUp={() => { drag.current = false; }}
        onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[arrowKey(e)]; if (d) { e.preventDefault(); setCur(Math.max(0, Math.min(N * N - 1, Math.max(cur, 0) + d))); } else if (e.key === ' ' && cur >= 0) { e.preventDefault(); keep(); paint(cur); } }}>
        {g.map((v, i) => <span key={i} style={{ background: v || undefined, outline: cur === i ? '2px solid #ff6b9d' : undefined }} />)}
      </div>
      <div className="grid grid-cols-6 gap-2">{PAL.map((c, i) => <button key={c} type="button" aria-label={`색 ${i + 1}`} aria-pressed={color === c} onClick={() => setColor(c)} className={`h-11 rounded-lg border-4 ${color === c ? 'border-white' : 'border-slate-700'}`} style={{ background: c }} />)}</div>
      <Row><Btn kind={color === '' ? 'on' : 'sub'} onClick={() => setColor('')}>지우개</Btn><Btn kind={fill ? 'on' : 'sub'} aria-pressed={fill} onClick={() => setFill(!fill)}>채우기</Btn><Btn disabled={!undo.length} onClick={() => { setPx(undo[undo.length - 1]); setUndo(undo.slice(0, -1)); }}>되돌리기</Btn><Btn onClick={() => { keep(); setPx(Array(N * N).fill('')); }}>모두 지우기</Btn><Btn kind="main" onClick={save}>PNG 저장</Btn></Row>
    </Shell>
  );
}

/* ----------------------------- 자유 그리기 판 (스티커·낙서·릴레이) ----------------------------- */
interface Ink { c: string; w: number; p: number[] }
const okInk = (l: unknown): l is Ink => { const x = l as Ink; return !!x && typeof x.c === 'string' && typeof x.w === 'number' && Array.isArray(x.p) && x.p.every((n) => typeof n === 'number'); };
const inkD = (p: number[]) => p.reduce((s, v, i) => s + (i % 2 ? `${v} ` : `${i ? 'L' : 'M'}${v},`), '') + (p.length === 2 ? `L${p[0] + 0.1},${p[1]}` : '');
const Inks = ({ list }: { list: Ink[] }) => <>{list.filter(okInk).map((l, i) => <path key={i} d={inkD(l.p)} stroke={l.c} strokeWidth={l.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</>;
function Draw({ ink, setInk, id, bg = '#fff', children }: { ink: Ink[]; setInk: (l: Ink[]) => void; id?: string; bg?: string; children?: React.ReactNode }) {
  const [c, setC] = useState(PAL[0]);
  const [w, setW] = useState(4);
  const on = useRef(false);
  const at = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * 200), Math.round(((e.clientY - r.top) / r.height) * 200)]; };
  return (
    <div className="space-y-2">
      <svg id={id} viewBox="0 0 200 200" role="img" aria-label="그림판" className="mx-auto block w-full max-w-sm touch-none cursor-crosshair rounded-xl" style={{ background: bg }}
        onPointerDown={(e) => { on.current = true; e.currentTarget.setPointerCapture(e.pointerId); setInk([...ink, { c, w, p: at(e) }].slice(-150)); }}
        onPointerMove={(e) => { if (!on.current || !ink.length) return; const last = ink[ink.length - 1]; if (last.p.length > 800) return; setInk([...ink.slice(0, -1), { ...last, p: [...last.p, ...at(e)] }]); }}
        onPointerUp={() => { on.current = false; }} onPointerCancel={() => { on.current = false; }}>
        {children}<Inks list={ink} />
      </svg>
      <div className="flex flex-wrap justify-center gap-1.5">{PAL.slice(0, 10).map((x, i) => <button key={x} type="button" aria-label={`색 ${i + 1}`} aria-pressed={c === x} onClick={() => setC(x)} className={`h-11 w-11 rounded-full border-4 ${c === x ? 'border-amber-400' : 'border-slate-700'}`} style={{ background: x }} />)}</div>
      <Row className="justify-center">{[2, 4, 9].map((x) => <Btn key={x} kind={w === x ? 'on' : 'sub'} onClick={() => setW(x)}>{{ 2: '가늘게', 4: '보통', 9: '굵게' }[x]}</Btn>)}<Btn disabled={!ink.length} onClick={() => setInk(ink.slice(0, -1))}>한 획 취소</Btn></Row>
    </div>
  );
}
const SHAPES: Record<string, string> = { 동그라미: 'M100 12 A88 88 0 1 1 99.9 12Z', 하트: 'M100 185 C10 120 5 70 30 40 C55 12 90 25 100 55 C110 25 145 12 170 40 C195 70 190 120 100 185Z', 별: 'M100 10 L125 75 L192 78 L140 120 L158 186 L100 148 L42 186 L60 120 L8 78 L75 75Z', 말풍선: 'M20 25 H180 Q192 25 192 40 V125 Q192 140 180 140 H95 L60 180 L65 140 H20 Q8 140 8 125 V40 Q8 25 20 25Z' };
export function StickerMaker() {
  const [ink, setInk] = useState<Ink[]>([]);
  const [shape, setShape] = useState('동그라미');
  const [text, setText] = useState('');
  const [bg, setBg] = useState('#ffd23f');
  const [n, setN] = useSaved('stickers', 0);
  return (
    <Shell title="스티커 제작" hint="모양을 고르고 낙서와 글자를 더해 투명 배경 PNG로 저장하세요." stats={[n > 0 && `만든 스티커 ${n}장`]}>
      <Row>{Object.keys(SHAPES).map((k) => <Btn key={k} kind={shape === k ? 'on' : 'sub'} onClick={() => setShape(k)}>{k}</Btn>)}</Row>
      <Draw id="sticker" ink={ink} setInk={setInk} bg="transparent"><path d={SHAPES[shape]} fill={bg} stroke="#fff" strokeWidth="8" /><text x="100" y="112" textAnchor="middle" fontSize={text.length > 6 ? 20 : 32} fontWeight="800" fill="#0f0c24" fontFamily="sans-serif">{text}</text></Draw>
      <div className="flex gap-2"><input className={field} value={text} maxLength={12} onChange={(e) => setText(e.target.value)} aria-label="스티커 글자" placeholder="글자 (선택)" /><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="바탕색" className="h-11 w-16 rounded-xl" /></div>
      <Row><Btn onClick={() => { setInk([]); setText(''); }}>새로</Btn><Btn kind="main" className="flex-1" onClick={() => { svgPng('sticker', '스티커.png', 512); setN((v) => v + 1); fx.gold(); logResult({ slug: 'sticker-maker', title: '스티커 제작', kind: 'make', text: text || shape }); }}>PNG 저장</Btn></Row>
    </Shell>
  );
}
export function DoodleBoard() {
  const [list, setList] = useSaved<{ ink: Ink[]; t: string; bg: string }[]>('doodles', []);
  const [ink, setInk] = useState<Ink[]>([]);
  const [t, setT] = useState('');
  const good = list.filter((d) => d && Array.isArray(d.ink) && typeof d.t === 'string');
  return (
    <Shell title="내 낙서 벽" hint="쪽지에 낙서와 한마디를 남겨 벽에 붙여요. 이 기기에만 남고 다른 사람에게는 보이지 않아요." stats={[`쪽지 ${good.length}장`]}>
      <Draw ink={ink} setInk={setInk} bg="#fff6c8" />
      <div className="flex gap-2"><input className={field} value={t} maxLength={40} onChange={(e) => setT(e.target.value)} aria-label="한마디" placeholder="한마디 (선택)" /><Btn kind="main" disabled={!ink.length && !t.trim()} onClick={() => { setList([{ ink, t: t.trim(), bg: pick(['#fff6c8', '#ffd9e6', '#d6f7e6', '#d9efff']) }, ...good].slice(0, 24)); setInk([]); setT(''); fx.pop(4); logResult({ slug: 'anonymous-doodle-board', title: '내 낙서 벽', kind: 'make', text: t.trim() || '낙서' }); }}>붙이기</Btn></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{good.map((d, i) => <figure key={good.length - i} className="p-2 text-slate-950 shadow-lg" style={{ background: d.bg, transform: `rotate(${((good.length - i) % 5) - 2}deg)` }}><svg viewBox="0 0 200 200" aria-hidden="true"><Inks list={d.ink} /></svg><figcaption className="text-center text-sm">{d.t}</figcaption><button type="button" className="min-h-11 w-full text-xs underline" onClick={() => setList(good.filter((x) => x !== d))}>떼기</button></figure>)}</div>
    </Shell>
  );
}

/* ----------------------------- 별자리 ----------------------------- */
export function Constellation() {
  const [sky, setSky] = useSaved('sky', { s: [] as number[][], name: '' });
  const [saved, setSaved] = useSaved<{ s: number[][]; name: string }[]>('skies', []);
  const good = sky.s.filter((p) => Array.isArray(p) && p.length === 2);
  const album = saved.filter((x) => x && Array.isArray(x.s) && typeof x.name === 'string');
  const pts = (l: number[][]) => l.map((p) => p.join(',')).join(' ');
  return (
    <Shell title="나만의 별자리" hint="밤하늘을 누르면 별이 생기고 차례로 이어져요. 이름을 붙여 보관하세요." stats={[`별 ${good.length}개`, album.length > 0 && `별자리 ${album.length}개`]}>
      <svg viewBox="0 0 300 220" role="img" aria-label={`별 ${good.length}개`} className="w-full cursor-crosshair rounded-xl bg-[linear-gradient(#0a0a2a,#2a1a4a)]" onClick={(e) => { if (good.length >= 40) return; const r = e.currentTarget.getBoundingClientRect(); setSky({ ...sky, s: [...good, [Math.round(((e.clientX - r.left) / r.width) * 300), Math.round(((e.clientY - r.top) / r.height) * 220)]] }); fx.tick(good.length * 4 + 20); }}>
        {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(i * 73) % 300} cy={(i * 41) % 220} r={0.4 + (i % 3) * 0.3} fill="#fff" opacity=".6" />)}
        <polyline points={pts(good)} fill="none" stroke="#8fd8ff" strokeWidth="1" opacity=".7" />{good.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#ffe36e" />)}
      </svg>
      <input className={field} value={sky.name} maxLength={14} onChange={(e) => setSky({ s: good, name: e.target.value })} aria-label="별자리 이름" placeholder="별자리 이름" />
      <Row><Btn disabled={!good.length} onClick={() => setSky({ ...sky, s: good.slice(0, -1) })}>별 하나 지우기</Btn><Btn onClick={() => setSky({ s: [], name: '' })}>새 하늘</Btn><Btn kind="main" className="flex-1" disabled={good.length < 2} onClick={() => { const n = sky.name.trim() || '이름 없는 별자리'; setSaved([{ s: good, name: n }, ...album].slice(0, 20)); setSky({ s: [], name: '' }); fx.gold(); logResult({ slug: 'my-constellation', title: '나만의 별자리', kind: 'make', text: n }); }}>보관하기</Btn></Row>
      <div className="grid grid-cols-3 gap-2">{album.map((a, i) => <figure key={i} className="rounded-lg bg-slate-950 p-1 text-center text-xs"><svg viewBox="0 0 300 220" aria-hidden="true"><polyline points={pts(a.s)} fill="none" stroke="#8fd8ff" strokeWidth="3" />{a.s.map((p, k) => <circle key={k} cx={p[0]} cy={p[1]} r="7" fill="#ffe36e" />)}</svg>{a.name}</figure>)}</div>
    </Shell>
  );
}

/* ----------------------------- 릴레이 소설·그림 릴레이 ----------------------------- */
const NEXT = ['그때 창밖에서 누군가 손을 흔들었다.', '하지만 문은 열리지 않았다. 대신 바닥이 열렸다.', '"그거, 제 건데요." 고양이가 말했다.', '시계는 거꾸로 돌고 있었다.', '주머니 속에서 모르는 열쇠가 나왔다.', '갑자기 모든 소리가 사라졌다.', '편지에는 단 한 줄, "뒤를 보지 마"라고 적혀 있었다.', '그날 이후 마을에는 월요일이 오지 않았다.', '누군가 먼저 다녀간 흔적이 있었다.', '웃음이 터진 건 바로 그 순간이었다.'];
const FIRST = ['엘리베이터가 13.5층에서 멈췄다.', '택배 상자 안에는 작은 바다가 들어 있었다.', '오늘 아침, 내 그림자가 먼저 일어났다.', '전화를 건 사람은 10년 뒤의 나였다.'];
export function RelayNovel() {
  const [l, setL] = useSaved<string[]>('relay-novel', []);
  const [t, setT] = useState('');
  const story = l.filter((x) => typeof x === 'string');
  const start = () => setL([pick(FIRST)]);
  return (
    <Shell title="릴레이 소설" hint="한 문장씩 번갈아 이어 써요. 상대는 준비된 문장을 던지는 봇이거나, 옆에 있는 친구!" stats={[story.length > 0 && `${story.length}문장`]}>
      {!story.length ? <Btn kind="main" className="w-full" onClick={start}>첫 문장 받기</Btn> : (
        <>
          <Box className="space-y-2 text-base">{story.map((s, i) => <p key={i}>{s}</p>)}</Box>
          <textarea className={`${field} min-h-20`} value={t} maxLength={200} onChange={(e) => setT(e.target.value)} aria-label="다음 문장" placeholder="다음 문장…" />
          <Row><Btn kind="main" disabled={!t.trim()} onClick={() => { const rest = NEXT.filter((x) => !story.includes(x)); setL([...story, t.trim(), ...(rest.length ? [pick(rest)] : [])]); setT(''); fx.flip(); }}>쓰고 봇에게 넘기기</Btn><Btn disabled={!t.trim()} onClick={() => { setL([...story, t.trim()]); setT(''); }}>쓰고 친구에게 넘기기</Btn><Btn onClick={() => setL(story.slice(0, -1))}>마지막 문장 지우기</Btn></Row>
          <Row><Btn onClick={() => { download('릴레이-소설.txt', URL.createObjectURL(new Blob([story.join('\n')], { type: 'text/plain' }))); logResult({ slug: 'relay-novel', title: '릴레이 소설', kind: 'make', text: story[0] }); }}>글 파일로 저장</Btn><Btn onClick={() => { if (window.confirm('이 이야기를 지우고 새로 시작할까요?')) start(); }}>새 이야기</Btn></Row>
        </>
      )}
    </Shell>
  );
}
const PROMPT = ['우산을 쓴 문어', '달에서 라면 먹는 토끼', '화난 선풍기', '구름 위의 버스 정류장', '춤추는 감자', '책을 읽는 공룡'];
export function ArtRelay() {
  const [steps, setSteps] = useState<{ t?: string; ink?: Ink[] }[]>(() => [{ t: pick(PROMPT) }]);
  const [ink, setInk] = useState<Ink[]>([]);
  const [t, setT] = useState('');
  const [pass, setPass] = useState(false);
  const last = steps[steps.length - 1];
  const done = steps.length >= 6;
  const next = (s: { t?: string; ink?: Ink[] }) => { const n = [...steps, s]; setSteps(n); setInk([]); setT(''); setPass(true); if (n.length >= 6) { fx.success(); logResult({ slug: 'art-story-relay', title: '그림·이야기 릴레이', kind: 'make', text: String(steps[0].t) }); } };
  return (
    <Shell title="그림·이야기 릴레이" hint="바로 앞 것만 보고 글은 그림으로, 그림은 글로 바꿔요. 기기를 돌려 가며 하면 더 웃겨요. 혼자 해도 돼요." stats={[`${Math.min(steps.length, 5)} / 5`]}>
      {done ? (
        <><ol className="space-y-3">{steps.map((s, i) => <li key={i} className="rounded-xl bg-slate-950/70 p-3 text-center"><p className="text-xs text-slate-300">{i ? `${i}번째` : '시작 문장'}</p>{s.ink ? <svg viewBox="0 0 200 200" className="mx-auto w-48 rounded-lg bg-white" role="img" aria-label={`${i}번째 그림`}><Inks list={s.ink} /></svg> : <b>{s.t}</b>}</li>)}</ol><Btn kind="main" className="w-full" onClick={() => { setSteps([{ t: pick(PROMPT) }]); setPass(false); }}>새 릴레이</Btn></>
      ) : pass ? <Box className="text-center"><p>다음 사람에게 기기를 넘기세요.</p><Btn kind="main" className="mt-3" onClick={() => setPass(false)}>내 차례예요</Btn></Box>
        : last.t ? <><Box className="text-center">이것을 그려 주세요: <b className="text-amber-300">{last.t}</b></Box><Draw ink={ink} setInk={setInk} /><Btn kind="main" className="w-full" disabled={!ink.length} onClick={() => next({ ink })}>다 그렸어요</Btn></>
          : <><svg viewBox="0 0 200 200" className="mx-auto w-full max-w-sm rounded-xl bg-white" role="img" aria-label="앞사람의 그림"><Inks list={last.ink ?? []} /></svg><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) next({ t: t.trim() }); }}><input className={field} value={t} maxLength={40} onChange={(e) => setT(e.target.value)} aria-label="그림 설명" placeholder="무엇을 그린 걸까요?" /><Btn kind="main" type="submit">쓰기</Btn></form></>}
    </Shell>
  );
}

/* ----------------------------- 캐릭터 ----------------------------- */
const PART: Record<string, string[]> = { 얼굴: ['동그란', '네모난', '길쭉한'], 눈: ['초롱', '웃는', '졸린', '놀란'], 입: ['미소', '활짝', '삐죽', '송곳니'], 머리: ['민머리', '더듬이', '곱슬', '뾰족', '모자'], 소품: ['없음', '안경', '볼터치', '리본'] };
export function CharacterMaker() {
  const [c, setC] = useSaved('character', { 얼굴: 0, 눈: 0, 입: 0, 머리: 1, 소품: 2, hue: 330, name: '', trait: '' });
  const at = (k: string) => { const v = (c as unknown as Record<string, number>)[k]; return Number.isInteger(v) && PART[k][v] ? v : 0; };
  const [team, setTeam] = useSaved<string[]>('characters', []);
  const set = (p: object) => setC((o) => ({ ...o, ...p }));
  const skin = `hsl(${c.hue} 75% 70%)`; const dark = `hsl(${c.hue} 60% 38%)`; const s = { stroke: '#0f0c24', strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const };
  return (
    <Shell title="나만의 캐릭터" hint="파츠를 고르고 이름과 특징을 붙여 주세요." stats={[team.length > 0 && `만든 친구 ${team.length}`]}>
      <svg id="character" viewBox="0 0 200 200" role="img" aria-label="내 캐릭터" className="mx-auto w-56 rounded-2xl" style={{ background: '#f5f1ff' }}>
        {at('머리') === 1 && <g {...s}><path d="M75 50 Q65 20 50 22" /><path d="M125 50 Q135 20 150 22" /><circle cx="48" cy="22" r="7" fill={dark} /><circle cx="152" cy="22" r="7" fill={dark} /></g>}
        {at('머리') === 2 && [55, 75, 100, 125, 145].map((x, i) => <circle key={x} cx={x} cy={50 - (2 - Math.abs(2 - i)) * 8} r="19" fill={dark} />)}
        {at('머리') === 3 && <path d="M45 75 L55 22 L78 52 L100 12 L122 52 L145 22 L155 75Z" fill={dark} />}
        {[<circle key="0" cx="100" cy="105" r="66" fill={skin} />, <rect key="1" x="38" y="44" width="124" height="122" rx="24" fill={skin} />, <ellipse key="2" cx="100" cy="105" rx="52" ry="76" fill={skin} />][at('얼굴')]}
        {at('머리') === 4 && <><path d="M52 62 Q100 0 148 62Z" fill="#ff6b9d" /><rect x="40" y="56" width="120" height="12" rx="6" fill="#cc2a66" /></>}
        {[76, 124].map((x) => <g key={x} {...s}>{[<circle key="0" cx={x} cy="96" r="7" fill="#0f0c24" />, <path key="1" d={`M${x - 10} 98 Q${x} 84 ${x + 10} 98`} />, <path key="2" d={`M${x - 10} 96 H${x + 10}`} />, <circle key="3" cx={x} cy="96" r="10" fill="#fff" />][at('눈')]}</g>)}
        <g {...s}>{[<path key="0" d="M84 128 Q100 142 116 128" />, <path key="1" d="M80 124 Q100 156 120 124Z" fill="#a3203f" />, <path key="2" d="M86 134 Q100 122 114 134" />, <path key="3" d="M82 126 H118 M90 127 L94 138 L98 127" />][at('입')]}</g>
        {at('소품') === 1 && <g {...s}><circle cx="76" cy="96" r="18" /><circle cx="124" cy="96" r="18" /><path d="M94 96 H106" /></g>}{at('소품') === 2 && <><circle cx="62" cy="118" r="9" fill="#ff6b9d" opacity=".5" /><circle cx="138" cy="118" r="9" fill="#ff6b9d" opacity=".5" /></>}{at('소품') === 3 && <path d="M100 176 L72 162 V190Z M100 176 L128 162 V190Z" fill="#e0405a" />}
      </svg>
      {Object.entries(PART).map(([k, l]) => <Row key={k}><span className="w-10 text-sm">{k}</span>{l.map((n, i) => <Btn key={n} kind={at(k) === i ? 'on' : 'sub'} aria-pressed={at(k) === i} onClick={() => set({ [k]: i })}>{n}</Btn>)}</Row>)}
      <label className="block text-sm">색<input type="range" min="0" max="359" value={c.hue} onChange={(e) => set({ hue: Number(e.target.value) })} className="h-11 w-full accent-sky-400" /></label>
      <div className="grid gap-2 sm:grid-cols-2"><input className={field} maxLength={12} value={c.name} onChange={(e) => set({ name: e.target.value })} aria-label="이름" placeholder="이름" /><input className={field} maxLength={24} value={c.trait} onChange={(e) => set({ trait: e.target.value })} aria-label="특징" placeholder="특징 (예: 비 오면 신남)" /></div>
      <Row><Btn onClick={() => { set({ ...Object.fromEntries(Object.entries(PART).map(([k, l]) => [k, rnd(l.length)])), hue: rnd(360) }); fx.boing(); }}>무작위</Btn><Btn kind="main" className="flex-1" onClick={() => { const n = c.name.trim() || '이름 없는 친구'; svgPng('character', `${n.replace(/[^가-힣\w -]/g, '')}.png`, 512); setTeam((t) => [`${n}${c.trait ? ` (${c.trait})` : ''}`, ...t].slice(0, 30)); fx.gold(); logResult({ slug: 'character-maker', title: '나만의 캐릭터', kind: 'make', text: n }); }}>보관하고 PNG 저장</Btn></Row>
      {team.length > 0 && <Box>{team.join(' · ')}</Box>}
    </Shell>
  );
}

/* ----------------------------- 세계관 ----------------------------- */
const LORE: Record<string, string[]> = { 배경: ['하늘에 떠 있는 섬들', '비가 그치지 않는 도시', '거대한 나무 속 왕국', '바닷속 유리 마을', '기차 위에서만 사는 나라'], 규칙: ['거짓말을 하면 머리색이 바뀐다', '이름을 잃으면 모습도 사라진다', '밤에는 그림자가 말을 한다', '기억을 화폐로 쓴다', '하루에 한 번만 시간을 되돌릴 수 있다'], 주인공: ['길을 못 찾는 우편배달부', '은퇴한 마법사', '별을 고치는 수리공', '비밀을 모으는 아이', '요리하는 용'], 갈등: ['세상의 색이 하나씩 사라진다', '아무도 기억 못 하는 약속', '두 개로 갈라진 달', '왕이 백 년째 잠들어 있다', '규칙을 어긴 사람이 나타났다'] };
export function WorldMaker() {
  const [w, setW] = useSaved('lore', { 이름: '', 배경: '', 규칙: '', 주인공: '', 갈등: '', 이야기: '' });
  const row = w as Record<string, string>;
  const put = (k: string, v: string) => setW((o) => ({ ...o, [k]: v }));
  const n = Object.values(row).filter((v) => v.trim()).length;
  const text = Object.entries(row).map(([k, v]) => `${k}: ${v || '(아직)'}`).join('\n');
  return (
    <Shell title="나만의 세계관" hint="카드를 뽑아 시작하고, 마음에 드는 대로 고쳐 쓰세요. 저절로 저장돼요.">
      <Bar label="완성도 (6칸)" value={n} max={6} />
      <input className={field} value={w.이름} maxLength={30} onChange={(e) => put('이름', e.target.value)} aria-label="세계 이름" placeholder="세계 이름" />
      {Object.entries(LORE).map(([k, l]) => <div key={k} className="space-y-1"><div className="flex items-center justify-between"><b className="text-sm">{k}</b><Btn onClick={() => { put(k, pick(l.filter((x) => x !== row[k]))); fx.flip(); }}>카드 뽑기</Btn></div><textarea className={`${field} min-h-16`} maxLength={300} value={row[k]} onChange={(e) => put(k, e.target.value)} aria-label={k} /></div>)}
      <div><b className="text-sm">첫 이야기</b><textarea className={`${field} mt-1 min-h-32`} maxLength={4000} value={w.이야기} onChange={(e) => put('이야기', e.target.value)} aria-label="첫 이야기" placeholder="어느 날, …" /></div>
      <Btn kind="main" className="w-full" onClick={() => { download(`${w.이름.replace(/[^가-힣\w -]/g, '') || '세계관'}.txt`, URL.createObjectURL(new Blob([text], { type: 'text/plain' }))); logResult({ slug: 'worldbuilding-maker', title: '나만의 세계관', kind: 'make', text: w.이름 || '이름 없는 세계' }); }}>글 파일로 저장</Btn>
    </Shell>
  );
}

/* ----------------------------- 방 꾸미기 ----------------------------- */
const FURN = '🛏️,🛋️,🪑,🪴,📚,🖼️,🪞,🕯️,🧸,🎸,🖥️,🐈,🪟,🚪,⏰,🧺'.split(',');
export function RoomDecor() {
  const [r, setR] = useSaved('room', { wall: 260, floor: 30, items: [] as { e: string; x: number; y: number; s: number }[] });
  const items = r.items.filter((i) => i && typeof i.e === 'string' && typeof i.x === 'number' && typeof i.y === 'number' && typeof i.s === 'number');
  const [sel, setSel] = useState(-1);
  const drag = useRef(false);
  const edit = (p: object) => setR({ ...r, items: items.map((v, i) => (i === sel ? { ...v, ...p } : v)) });
  const at = (e: React.PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); return { x: Math.max(4, Math.min(96, ((e.clientX - b.left) / b.width) * 100)), y: Math.max(6, Math.min(95, ((e.clientY - b.top) / b.height) * 100)) }; };
  return (
    <Shell title="나만의 방 꾸미기" hint="가구를 넣고 끌어서 옮기세요. 고른 가구는 아래 단추로도 옮길 수 있어요." stats={[`가구 ${items.length}개`]}>
      <div className="relative mx-auto aspect-[4/3] w-full touch-none overflow-hidden rounded-xl" style={{ background: `linear-gradient(hsl(${r.wall} 45% 72%) 62%, hsl(${r.floor} 45% 42%) 62%)` }} onPointerMove={(e) => { if (drag.current && sel >= 0) edit(at(e)); }} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
        {items.map((f, i) => <button key={i} type="button" aria-label={`${f.e} 고르기`} aria-pressed={sel === i} onPointerDown={() => { setSel(i); drag.current = true; }} onClick={() => setSel(i)} className={`absolute touch-none leading-none ${sel === i ? 'outline-2 outline-dashed outline-slate-950' : ''}`} style={{ left: `${f.x}%`, top: `${f.y}%`, fontSize: 24 * f.s, transform: 'translate(-50%,-50%)' }}>{f.e}</button>)}
      </div>
      <div className="grid grid-cols-8 gap-1">{FURN.map((e) => <button key={e} type="button" aria-label={`${e} 넣기`} disabled={items.length >= 30} onClick={() => { setR({ ...r, items: [...items, { e, x: 50, y: 70, s: 2 }] }); setSel(items.length); fx.pop(3); }} className="min-h-11 rounded-lg bg-slate-950 text-2xl">{e}</button>)}</div>
      {sel >= 0 && items[sel] && <Row>{([['◀', -5, 0], ['▶', 5, 0], ['▲', 0, -5], ['▼', 0, 5]] as [string, number, number][]).map(([n, x, y]) => <Btn key={n} aria-label={`옮기기 ${n}`} onClick={() => edit({ x: Math.max(4, Math.min(96, items[sel].x + x)), y: Math.max(6, Math.min(95, items[sel].y + y)) })}>{n}</Btn>)}<Btn onClick={() => edit({ s: Math.min(4, items[sel].s + 0.3) })}>크게</Btn><Btn onClick={() => edit({ s: Math.max(0.8, items[sel].s - 0.3) })}>작게</Btn><Btn onClick={() => { setR({ ...r, items: items.filter((_, i) => i !== sel) }); setSel(-1); }}>치우기</Btn></Row>}
      <div className="grid grid-cols-2 gap-3 text-sm"><label>벽지<input type="range" min="0" max="359" value={r.wall} onChange={(e) => setR({ ...r, wall: Number(e.target.value) })} className="h-11 w-full" /></label><label>바닥<input type="range" min="0" max="359" value={r.floor} onChange={(e) => setR({ ...r, floor: Number(e.target.value) })} className="h-11 w-full" /></label></div>
    </Shell>
  );
}

/* ----------------------------- 창작 프로젝트 ----------------------------- */
const PLAN: Record<string, string[]> = { '짧은 이야기': ['떠오르는 장면 세 개 적기', '주인공이 원하는 것 한 문장', '첫 문장 다섯 개 써 보기', '가운데 사건 쓰기', '끝부터 거꾸로 써 보기', '소리 내어 읽고 고치기', '제목 붙이고 완성'], '사진 연작': ['주제 색 하나 고르기', '집 안에서 그 색 다섯 장', '길에서 다섯 장', '그림자만 다섯 장', '가장 좋은 일곱 장 고르기', '순서 정하기', '한 줄 설명 붙이고 완성'], '나만의 노래': ['흥얼거린 가락 녹음', '하고 싶은 말 열 줄', '후렴 두 줄 정하기', '1절 쓰기', '2절에서 장면 바꾸기', '박자에 맞춰 줄이기', '처음부터 불러 녹음'] };
export function CreativeProject() {
  const [p, setP] = useSaved('project', { kind: '', done: 0, notes: [] as string[], last: '' });
  const [t, setT] = useState('');
  const steps = PLAN[p.kind];
  const done = Math.max(0, Math.min(7, Math.floor(p.done)));
  if (!steps) return <Shell title="창작 프로젝트" hint="일곱 걸음으로 작품 하나를 끝내요. 며칠이 걸려도 여기서 이어 가면 돼요."><div className="grid gap-2">{Object.keys(PLAN).map((k) => <Btn key={k} kind="main" onClick={() => setP({ kind: k, done: 0, notes: [], last: '' })}>{k} 만들기</Btn>)}</div></Shell>;
  return (
    <Shell title={`창작 프로젝트: ${p.kind}`} stats={[`${done} / 7 걸음`]}>
      <Bar label="진행" value={done} max={7} />
      <ol className="space-y-2">{steps.map((s, i) => <li key={s} className={`rounded-xl p-3 text-sm ${i < done ? 'bg-emerald-950' : i === done ? 'border-2 border-amber-400 bg-slate-950' : 'bg-slate-950/50 text-slate-300'}`}>{i < done ? '✔ ' : `${i + 1}. `}{s}{p.notes[i] && <p className="mt-1 whitespace-pre-line text-slate-200">{String(p.notes[i])}</p>}</li>)}</ol>
      {done < 7 ? <><textarea className={`${field} min-h-28`} maxLength={2000} value={t} onChange={(e) => setT(e.target.value)} aria-label="이번 걸음의 메모나 결과" placeholder="이번 걸음에서 만든 것이나 메모" /><Btn kind="main" className="w-full" onClick={() => { setP({ ...p, done: done + 1, notes: [...p.notes.slice(0, done), t.trim()] }); setT(''); fx.success(); if (done === 6) logResult({ slug: 'creative-project', title: '창작 프로젝트', kind: 'make', text: `${p.kind} 완성` }); }}>이 걸음 끝!</Btn></> : <Say>작품을 완성했어요. 정말 대단해요!</Say>}
      <Row><Btn onClick={() => download('창작-프로젝트.txt', URL.createObjectURL(new Blob([steps.map((s, i) => `${i + 1}. ${s}\n${p.notes[i] ?? ''}`).join('\n\n')], { type: 'text/plain' })))}>글 파일로 저장</Btn><Btn onClick={() => { if (window.confirm('이 프로젝트를 지우고 새로 고를까요?')) setP({ kind: '', done: 0, notes: [], last: '' }); }}>다른 프로젝트</Btn></Row>
    </Shell>
  );
}
