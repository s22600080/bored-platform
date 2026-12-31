'use client';

import React, { useEffect, useRef, useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';
import { logResult, readGame } from '@/lib/gameStore';
import {
  YACHT,
  baskinCount,
  connectHard,
  connectMove,
  dropAt,
  lineWin,
  moves,
  omokHard,
  omokMove,
  othelloHard,
  othelloMove,
  othelloPut,
  strikeBall,
  ticMove,
  winCells,
  yachtScore,
  type Grid,
} from '@/lib/rules';
import { Box, Btn, Row, Say, Shell, field, pick, rnd, shuffle, useLater, useSaved } from './kit';

/** 봇과의 전적: 승·패·무 */
function useRecord(key: string, title: string, slug = key, level = ''): [string, (r: 'w' | 'l' | 'd') => void] {
  const [rec, set] = useSaved(`rec:${key}`, { w: 0, l: 0, d: 0 });
  return [
    `${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ''}`,
    (r) => {
      // 다른 탭에서 둔 판이 지워지지 않게 저장된 전적에 더한다
      const now = readGame(`rec:${key}`, { w: 0, l: 0, d: 0 });
      set({ ...now, [r]: now[r] + 1 });
      logResult({ slug, title, kind: 'play', text: { w: '봇에게 이김', l: '봇에게 짐', d: '봇과 비김' }[r] + (level ? ` (${level})` : ''), score: r === 'w' ? 1 : 0 });
      if (r === 'w') {
        fx.success();
        vibrate([15, 40, 15]);
      } else if (r === 'l') fx.fail();
    },
  ];
}

/* ------------------------- 오목·사목·틱택토·오델로 ------------------------- */
interface BoardCfg {
  slug: string;
  title: string;
  hint: string;
  w: number;
  h: number;
  start?: Grid;
  look: 'go' | 'drop' | 'tic' | 'flip';
}
const BOARDS: Record<string, BoardCfg> = {
  omok: { slug: 'omok', title: '오목', hint: '가로·세로·대각선으로 다섯 개를 먼저 이으면 이겨요. 금수는 없어요.', w: 13, h: 13, look: 'go' },
  connect: { slug: 'connect-four', title: '사목', hint: '줄을 고르면 아래로 떨어져요. 네 개를 먼저 이으세요.', w: 7, h: 6, look: 'drop' },
  tic: { slug: 'tic-tac-toe', title: '틱택토', hint: '세 개를 먼저 이으세요. 봇은 가끔 딴생각을 해요.', w: 3, h: 3, look: 'tic' },
  othello: { slug: 'othello', title: '오델로', hint: '상대 돌을 사이에 끼워 뒤집어요. 점이 있는 칸에 둘 수 있어요.', w: 8, h: 8, look: 'flip' },
};
const blank = (c: BoardCfg): Grid => {
  const b = Array(c.w * c.h).fill(0) as Grid;
  if (c.look === 'flip') {
    b[27] = b[36] = 2;
    b[28] = b[35] = 1;
  }
  return b;
};
function BoardGame({ id }: { id: keyof typeof BOARDS }) {
  const c = BOARDS[id];
  // 나갔다 와도 두던 판이 남는다. past는 무르기에 쓰는, 내가 두기 전의 판들이다.
  const [game, setGame] = useSaved(`board:${c.slug}`, { b: [] as Grid, turn: 1, last: -1, past: [] as Grid[], easy: false, level: -1, undone: false });
  // 옛 저장에는 easy만 있다
  const levels = c.look === 'tic' ? 2 : 3;
  const level = Math.min(levels - 1, [0, 1, 2].includes(game.level) ? game.level : game.easy ? 0 : 1);
  const name = ['쉬움', '보통', '어려움'][level];
  const fine = (g: unknown): g is Grid => Array.isArray(g) && g.length === c.w * c.h && g.every((v) => v === 0 || v === 1 || v === 2);
  const b = fine(game.b) ? game.b : blank(c);
  const { turn, last, undone } = game;
  const past = game.past.filter(fine);
  const [msg, setMsg] = useState(() => (turn === 0 ? '끝난 판이에요. 새 판을 눌러 보세요.' : b.some((v, i) => v !== blank(c)[i]) ? '두던 판을 이어서 해요.' : '먼저 두세요.'));
  const [record, add] = useRecord(level === 1 ? c.slug : `${c.slug}:${level ? 'hard' : 'easy'}`, c.title, c.slug, name);
  const later = useLater();
  // 오목 칸은 폰에서 손가락보다 작다. 터치 화면에서는 한 번 눌러 자리를 고르고, 같은 칸을 다시 눌러 둔다.
  const [aim, setAim] = useState(-1);
  const goal = { go: 5, drop: 4, tic: 3, flip: 0 }[c.look];
  const end = (r: 'w' | 'l' | 'd', text: string) => {
    setGame((p) => ({ ...p, turn: 0 }));
    // 무르기를 쓴 판은 이겨도 전적에 넣지 않는다
    if (undone && r === 'w') return setMsg(`${text} 무르기를 쓴 판이라 전적에는 넣지 않았어요.`);
    setMsg(text);
    add(r);
  };
  const isOver = (g: Grid, at: number): boolean => {
    if (c.look === 'flip') {
      if (moves(g, 1).length || moves(g, 2).length) return false;
      const me = g.filter((v) => v === 1).length;
      const bot = g.filter((v) => v === 2).length;
      end(me > bot ? 'w' : me < bot ? 'l' : 'd', `${me} 대 ${bot}, ${me > bot ? '이겼어요!' : me < bot ? '졌어요.' : '비겼어요.'}`);
      return true;
    }
    if (lineWin(g, c.w, c.h, at, goal)) {
      end(g[at] === 1 ? 'w' : 'l', g[at] === 1 ? '이겼어요!' : '봇이 이겼어요.');
      return true;
    }
    if (!g.includes(0)) {
      end('d', '비겼어요.');
      return true;
    }
    return false;
  };
  const bot = (g: Grid) => {
    setGame((p) => ({ ...p, turn: 2 }));
    setMsg('봇이 생각하고 있어요…');
    later(() => {
      let at: number;
      let n: Grid;
      // 쉬움: 가끔 가까운 아무 칸에나 둔다
      const slip = level === 0 && Math.random() < 0.35;
      const hard = level === 2;
      if (c.look === 'flip') {
        at = slip ? pick(moves(g, 2)) : hard ? othelloHard(g, Math.random) : othelloMove(g, Math.random);
        n = othelloPut(g, at, 2);
      } else {
        const free = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        const near = free.filter((i) => c.look !== 'go' || g.some((v, k) => v && Math.abs((k % c.w) - (i % c.w)) <= 1 && Math.abs(Math.floor(k / c.w) - Math.floor(i / c.w)) <= 1));
        at = slip ? (c.look === 'drop' ? dropAt(g, pick(free) % 7) : pick(near.length ? near : free)) : c.look === 'go' ? (hard ? omokHard : omokMove)(g, c.w, Math.random) : c.look === 'drop' ? dropAt(g, (hard ? connectHard : connectMove)(g, Math.random)) : ticMove(g, Math.random);
        n = [...g];
        n[at] = 2;
      }
      setGame((p) => ({ ...p, b: n, last: at }));
      fx.tick(10);
      if (isOver(n, at)) return;
      if (c.look === 'flip' && !moves(n, 1).length) {
        setMsg('둘 곳이 없어서 봇이 한 번 더 둬요.');
        return bot(n);
      }
      setGame((p) => ({ ...p, turn: 1 }));
      setMsg('내 차례예요.');
    }, 450);
  };
  // 봇이 두기 전에 나갔다 왔으면 봇부터 이어서 둔다
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    if (turn === 2) bot(b);
  });
  const play = (cell: number) => {
    if (turn === 2) return setMsg('봇 차례예요. 잠깐만 기다려요.');
    if (turn !== 1) return;
    let at = cell;
    let n: Grid;
    if (c.look === 'flip') {
      if (!moves(b, 1).includes(at)) return setMsg('점이 있는 칸에만 둘 수 있어요.');
      n = othelloPut(b, at, 1);
    } else {
      if (c.look === 'drop') at = dropAt(b, cell % 7);
      if (at < 0 || b[at]) return setMsg('이미 돌이 있어요. 다른 칸에 두세요.');
      if (c.look === 'go' && aim !== at && window.matchMedia('(pointer: coarse)').matches) { setAim(at); return setMsg('여기가 맞으면 한 번 더 눌러요.'); }
      setAim(-1);
      n = [...b];
      n[at] = 1;
    }
    setGame((p) => ({ ...p, b: n, last: at, past: [...past, b].slice(-30) }));
    if (isOver(n, at)) return;
    if (c.look === 'flip' && !moves(n, 2).length) return setMsg('봇이 둘 곳이 없어요. 한 번 더 두세요.');
    bot(n);
  };
  const reset = () => {
    if (turn === 2) return;
    setAim(-1);
    setGame((p) => ({ ...p, b: blank(c), last: -1, turn: 1, past: [], undone: false }));
    setMsg('먼저 두세요.');
  };
  const undo = () => {
    if (turn !== 1 || !past.length) return;
    setAim(-1);
    setGame((p) => ({ ...p, b: past[past.length - 1], last: -1, past: past.slice(0, -1), undone: true }));
    setMsg('한 수 물렀어요.');
  };
  const won = turn === 0 && c.look !== 'flip' && last >= 0 ? winCells(b, c.w, c.h, last, goal) : [];
  const can = c.look === 'flip' && turn === 1 ? moves(b, 1) : [];
  const count = (w: number) => b.filter((v) => v === w).length;
  const bg = { go: 'bg-[#d8a857]', drop: 'bg-indigo-700', tic: 'bg-slate-950', flip: 'bg-emerald-800' }[c.look];
  const cell = { go: 'border border-[#8a6424]', drop: 'p-[8%]', tic: 'border-2 border-slate-600', flip: 'border border-emerald-950 p-[8%]' }[c.look];
  return (
    <Shell title={c.title} hint={c.hint} stats={[record, c.look === 'flip' && `나 ${count(1)} · 봇 ${count(2)}`]}>
      <div className={`grid overflow-hidden rounded-xl ${c.look === 'go' ? '-mx-3 sm:mx-auto sm:w-full' : 'mx-auto w-full'} ${bg}`} style={{ gridTemplateColumns: `repeat(${c.w}, minmax(0, 1fr))`, maxWidth: c.look === 'tic' ? 300 : 460 }}>
        {b.map((v, i) => {
          const where = c.look === 'drop' ? `${(i % 7) + 1}번 줄` : `${Math.floor(i / c.w) + 1}행 ${(i % c.w) + 1}열`;
          return (
            <button key={i} type="button" onClick={() => play(i)} aria-label={`${where} ${['빈칸', '내 돌', '봇 돌'][v]}${won.includes(i) ? ', 이긴 줄' : ''}`} className={`flex aspect-square items-center justify-center ${cell}`}>
              {c.look === 'tic' ? (
                <span className={`text-5xl font-bold ${won.includes(i) ? 'underline' : ''} ${v === 1 ? 'text-amber-300' : 'text-sky-400'}`}>{['', 'O', 'X'][v]}</span>
              ) : (
                <span
                  className={`block rounded-full ${c.look === 'go' ? 'h-[88%] w-[88%]' : 'h-full w-full'} ${won.includes(i) ? 'outline-4 outline-emerald-400' : aim === i ? 'outline-4 outline-rose-600 bg-slate-950/40' : last === i ? 'outline-2 outline-sky-400' : ''} ${
                    v === 0 ? (c.look === 'drop' ? 'bg-slate-950' : '') : v === 1 ? (c.look === 'drop' ? 'bg-amber-400' : 'bg-slate-950') : c.look === 'drop' ? 'bg-rose-500' : 'bg-slate-50'
                  }`}
                >
                  {can.includes(i) && <span className="mx-auto mt-[35%] block h-[30%] w-[30%] rounded-full bg-emerald-300" />}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Say>{msg}</Say>
      <Row>
        <Btn disabled={turn !== 1 || !past.length} onClick={undo}>무르기</Btn>
        <Btn disabled={turn === 2 || (turn === 1 && past.length > 0)} onClick={() => setGame((p) => ({ ...p, level: (level + 1) % levels }))}>봇: {name}</Btn>
        <Btn kind="main" className="flex-1" disabled={turn === 2} onClick={reset}>새 판</Btn>
      </Row>
    </Shell>
  );
}
export const Omok = () => <BoardGame id="omok" />;
export const ConnectFour = () => <BoardGame id="connect" />;
export const TicTacToe = () => <BoardGame id="tic" />;
export const Othello = () => <BoardGame id="othello" />;

/* ----------------------------- 묵찌빠 ----------------------------- */
const RPS = ['묵', '찌', '빠'];
const ICON = ['✊', '✌️', '🖐️'];
export function MukJjiPpa() {
  const [atk, setAtk] = useState<0 | 1 | 2>(0); // 0 가위바위보, 1 내 공격, 2 봇 공격
  const [hands, setHands] = useState<[number, number] | null>(null);
  const [msg, setMsg] = useState('먼저 가위바위보로 공격권을 정해요.');
  const [record, add] = useRecord('muk-jji-ppa', '묵찌빠');
  const go = (me: number) => {
    const bot = rnd(3);
    setHands([me, bot]);
    if (me === bot) {
      if (!atk) return setMsg('비겼어요. 다시!');
      const win = atk === 1;
      add(win ? 'w' : 'l');
      setMsg(`${RPS[me]}! ${win ? '내 공격 성공, 이겼어요!' : '봇의 공격 성공, 졌어요.'} 다시 하려면 가위바위보부터.`);
      return setAtk(0);
    }
    const mine = (me + 1) % 3 === bot;
    setAtk(mine ? 1 : 2);
    setMsg(mine ? '내 공격이에요. 봇과 같은 걸 내면 이겨요!' : '봇의 공격이에요. 봇과 다른 걸 내야 해요!');
    fx.flip();
  };
  return (
    <Shell title="묵찌빠" hint="공격하는 쪽이 상대와 같은 모양을 내면 이겨요." stats={[record, ['가위바위보', '내 공격', '봇 공격'][atk]]}>
      <div className="flex justify-around rounded-xl bg-slate-950/70 p-5 text-center text-sm">
        {['나', '봇'].map((n, i) => (
          <div key={n}>
            <div className="text-6xl" aria-hidden="true">{hands ? ICON[hands[i]] : '❔'}</div>
            <p className="mt-2">{n} {hands ? RPS[hands[i]] : ''}</p>
          </div>
        ))}
      </div>
      <Say>{msg}</Say>
      <div className="grid grid-cols-3 gap-2">
        {RPS.map((n, i) => (
          <Btn key={n} kind="main" onClick={() => go(i)}>{ICON[i]} {n}</Btn>
        ))}
      </div>
    </Shell>
  );
}

/* ----------------------------- 숫자야구 ----------------------------- */
const CODES = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, '0')).filter((s) => new Set(s).size === 3);
export function NumberBaseball() {
  const [secret, setSecret] = useState(() => pick(CODES));
  const [mine, setMine] = useState('');
  const [text, setText] = useState('');
  const [log, setLog] = useState<{ me: string; mr: string; bot: string; br: string }[]>([]);
  const [left, setLeft] = useState(CODES);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState('봇이 맞힐 내 숫자 세 자리를 정하세요.');
  const [record, add] = useRecord('number-baseball', '숫자야구');
  const say = ([s, b]: [number, number]) => (s || b ? `${s}S ${b}B` : '아웃');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!CODES.includes(text)) return setMsg('서로 다른 숫자 세 개를 적어 주세요.');
    setText('');
    if (!mine) {
      setMine(text);
      return setMsg('좋아요. 이제 봇의 숫자를 맞혀 보세요.');
    }
    const a = strikeBall(secret, text);
    const g = pick(left);
    const r = strikeBall(mine, g);
    setLeft(left.filter((c) => c !== g && strikeBall(c, g).join() === r.join()));
    setLog([{ me: text, mr: say(a), bot: g, br: say(r) }, ...log]);
    const w = a[0] === 3;
    const l = r[0] === 3;
    if (w || l) {
      setOver(true);
      add(w && l ? 'd' : w ? 'w' : 'l');
      setMsg(w && l ? '동시에 맞혔어요!' : w ? `맞혔어요! ${log.length + 1}번 만이에요.` : `봇이 먼저 맞혔어요. 봇의 숫자는 ${secret}.`);
    } else setMsg(`${text} → ${say(a)}`);
  };
  const reset = () => {
    setSecret(pick(CODES));
    setMine('');
    setLog([]);
    setLeft(CODES);
    setOver(false);
    setMsg('봇이 맞힐 내 숫자 세 자리를 정하세요.');
  };
  return (
    <Shell title="숫자야구" hint="자리까지 맞으면 S(스트라이크), 숫자만 맞으면 B(볼). 봇과 동시에 상대 숫자를 맞혀요." stats={[record, mine && `내 숫자 ${mine}`]}>
      <Say>{msg}</Say>
      {over ? (
        <Btn kind="main" className="w-full" onClick={reset}>새 판</Btn>
      ) : (
        <form onSubmit={submit} className="flex gap-2">
          <input className={field} value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" aria-label={mine ? '봇의 숫자 추측' : '내 숫자'} placeholder="예: 407" />
          <Btn kind="main" type="submit">{mine ? '던지기' : '정하기'}</Btn>
        </form>
      )}
      {log.length > 0 && (
        <table className="w-full text-center text-sm">
          <thead className="text-slate-300">
            <tr><th className="p-1">내 추측</th><th>결과</th><th>봇의 추측</th><th>결과</th></tr>
          </thead>
          <tbody className="font-mono">
            {log.map((x) => (
              <tr key={x.bot} className="border-t border-slate-700"><td className="p-1.5">{x.me}</td><td className="text-amber-300">{x.mr}</td><td>{x.bot}</td><td className="text-sky-300">{x.br}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </Shell>
  );
}

/* ----------------------------- 배스킨라빈스 31 ----------------------------- */
export function Game31() {
  const [n, setN] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [msg, setMsg] = useState('한 번에 1~3개씩 이어 불러요. 31을 부르면 져요.');
  const [record, add] = useRecord('game-31', '서른하나 게임');
  const later = useLater();
  const [wait, setWait] = useState(false);
  const call = (from: number, k: number, who: string) => {
    const said = Array.from({ length: k }, (_, i) => from + i + 1).join(', ');
    setN(from + k);
    setLog((l) => [`${who}: ${said}`, ...l].slice(0, 8));
    return from + k;
  };
  const go = (k: number) => {
    const at = call(n, k, '나');
    if (at >= 31) {
      add('l');
      return setMsg('31을 불러 버렸어요. 졌어요!');
    }
    setWait(true);
    setMsg('봇이 세고 있어요…');
    later(() => {
      const b = call(at, Math.random() < 0.3 ? Math.min(31 - at, rnd(3) + 1) : baskinCount(at, Math.random), '봇');
      setWait(false);
      if (b >= 31) {
        add('w');
        setMsg('봇이 31을 불렀어요. 이겼어요!');
      } else setMsg('내 차례예요.');
    }, 600);
  };
  return (
    <Shell title="서른하나 게임" hint="31을 부르는 사람이 지는 숫자 부르기 게임이에요." stats={[record]}>
      <p className="font-display text-center text-7xl text-amber-300">{n}</p>
      <Say>{msg}</Say>
      {n >= 31 ? (
        <Btn kind="main" className="w-full" onClick={() => { setN(0); setLog([]); setMsg('먼저 부르세요.'); }}>새 판</Btn>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((k) => <Btn key={k} kind="main" disabled={wait || n + k > 31} onClick={() => go(k)}>{k}개</Btn>)}
        </div>
      )}
      {log.length > 0 && <Box><ul>{log.map((l) => <li key={l}>{l}</li>)}</ul></Box>}
    </Shell>
  );
}

/* ----------------------------- 도둑잡기 ----------------------------- */
interface Maid { me: string[]; bot: string[] }
const unpair = (h: string[]) => h.filter((x) => x === '🃏' || h.filter((y) => y === x).length % 2 === 1);
const dealMaid = (): Maid => {
  const d = shuffle([...'🍎🍇🍋🍑🥝🍒🍉🍍'].flatMap((x) => [x, x]).concat('🃏'));
  return { me: shuffle(unpair(d.slice(0, 8))), bot: shuffle(unpair(d.slice(8))) };
};
export function OldMaid() {
  const [h, setH] = useState(dealMaid);
  const [wait, setWait] = useState(false);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState('봇의 카드 중 한 장을 뽑으세요.');
  const [record, add] = useRecord('old-maid', '도둑잡기');
  const later = useLater();
  const check = (x: Maid): boolean => {
    if (x.me.length && x.bot.length) return false;
    setOver(true);
    add(x.me.length ? 'l' : 'w');
    setMsg(x.me.length ? '조커가 내 손에 남았어요. 졌어요!' : '카드를 다 털었어요. 이겼어요!');
    return true;
  };
  const draw = (i: number) => {
    const card = h.bot[i];
    const next = { me: shuffle(unpair([...h.me, card])), bot: h.bot.filter((_, k) => k !== i) };
    setH(next);
    setMsg(card === '🃏' ? '으악, 조커예요!' : `${card} 짝을 맞춰 버렸어요.`);
    fx.flip();
    if (check(next)) return;
    setWait(true);
    later(() => {
      const k = rnd(next.me.length);
      const got = next.me[k];
      const after = { me: next.me.filter((_, j) => j !== k), bot: shuffle(unpair([...next.bot, got])) };
      setH(after);
      setWait(false);
      setMsg(got === '🃏' ? '봇이 조커를 가져갔어요! 내 차례예요.' : `봇이 ${got}를 가져갔어요. 내 차례예요.`);
      check(after);
    }, 1100);
  };
  return (
    <Shell title="도둑잡기" hint="짝이 맞으면 버려요. 마지막에 조커를 든 쪽이 져요." stats={[record]}>
      <div className="space-y-2">
        <p className="text-sm font-semibold">봇의 손 ({h.bot.length}장)</p>
        <div className="flex min-h-20 flex-wrap gap-2">
          {h.bot.map((c, i) => (
            <button key={i} type="button" disabled={wait || over} onClick={() => draw(i)} aria-label={`봇의 ${i + 1}번째 카드 뽑기`} className="h-20 w-14 rounded-lg border-2 border-slate-500 bg-indigo-700 text-3xl enabled:hover:-translate-y-2">
              {over ? c : ''}
            </button>
          ))}
        </div>
      </div>
      <Say>{msg}</Say>
      <div className="space-y-2">
        <p className="text-sm font-semibold">내 손 ({h.me.length}장)</p>
        <div className="flex min-h-20 flex-wrap gap-2">
          {h.me.map((c) => <span key={c} className="flex h-20 w-14 items-center justify-center rounded-lg bg-slate-50 text-3xl">{c}</span>)}
        </div>
      </div>
      {over && <Btn kind="main" className="w-full" onClick={() => { setH(dealMaid()); setOver(false); setMsg('봇의 카드 중 한 장을 뽑으세요.'); }}>새 판</Btn>}
    </Shell>
  );
}

/* ----------------------------- 배 찾기 ----------------------------- */
const SEA = 7;
const SHIPS = [4, 3, 3, 2];
function placeShips(): number[] {
  for (;;) {
    const b = Array(SEA * SEA).fill(0) as number[];
    const ok = SHIPS.every((len, id) => {
      for (let t = 0; t < 80; t += 1) {
        const flat = Math.random() < 0.5;
        const x = rnd(flat ? SEA - len + 1 : SEA);
        const y = rnd(flat ? SEA : SEA - len + 1);
        const cells = Array.from({ length: len }, (_, i) => (flat ? y * SEA + x + i : (y + i) * SEA + x));
        if (cells.every((c) => !b[c])) {
          cells.forEach((c) => (b[c] = id + 1));
          return true;
        }
      }
      return false;
    });
    if (ok) return b;
  }
}
function aim(sea: number[], shot: boolean[]): number {
  const sunk = (id: number) => sea.every((v, i) => v !== id || shot[i]);
  const near = (i: number) => [i % SEA ? i - 1 : -1, i % SEA < SEA - 1 ? i + 1 : -1, i - SEA, i + SEA].filter((k) => k >= 0 && k < SEA * SEA && !shot[k]);
  const hits = sea.map((v, i) => (v && shot[i] && !sunk(v) ? i : -1)).filter((i) => i >= 0);
  const line = hits.flatMap((a) => hits.flatMap((c) => (c - a === 1 || c - a === SEA ? [a - (c - a), c + (c - a)] : []))).filter((k) => hits.some((x) => near(x).includes(k)));
  if (line.length) return pick(line);
  const side = hits.flatMap(near);
  if (side.length) return pick(side);
  const free = shot.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const even = free.filter((i) => (Math.floor(i / SEA) + (i % SEA)) % 2 === 0);
  return pick(even.length ? even : free);
}
const noShot = () => Array(SEA * SEA).fill(false) as boolean[];
export function Battleship() {
  const [bot, setBot] = useState(placeShips);
  const [me, setMe] = useState(placeShips);
  const [mine, setMine] = useState(noShot); // 내가 쏜 곳
  const [his, setHis] = useState(noShot);
  const [state, setState] = useState<'place' | 'me' | 'bot' | 'end'>('place');
  const [msg, setMsg] = useState('내 배 위치가 마음에 들면 시작하세요.');
  const [record, add] = useRecord('battleship', '배 찾기');
  const later = useLater();
  const dead = (sea: number[], shot: boolean[]) => sea.every((v, i) => !v || shot[i]);
  const fire = (i: number) => {
    if (state !== 'me' || mine[i]) return;
    const s = [...mine];
    s[i] = true;
    setMine(s);
    const id = bot[i];
    if (id) fx.pop(6);
    else fx.tick(2);
    if (dead(bot, s)) {
      setState('end');
      add('w');
      return setMsg('봇의 배를 모두 찾았어요. 이겼어요!');
    }
    setMsg(id ? (bot.every((v, k) => v !== id || s[k]) ? '명중! 한 척을 가라앉혔어요.' : '명중!') : '물이에요.');
    setState('bot');
    later(() => {
      const k = aim(me, his);
      const h = [...his];
      h[k] = true;
      setHis(h);
      if (dead(me, h)) {
        setState('end');
        add('l');
        return setMsg('내 배가 모두 가라앉았어요.');
      }
      setState('me');
      setMsg(me[k] ? '봇이 내 배를 맞혔어요! 내 차례예요.' : '봇은 빗나갔어요. 내 차례예요.');
    }, 750);
  };
  const board = (sea: number[], shot: boolean[], own: boolean) => (
    <div className="grid grid-cols-7 gap-0.5 rounded-xl bg-slate-950 p-1.5">
      {sea.map((v, i) => {
        const look = shot[i] ? (v ? 'bg-rose-600' : 'bg-slate-600') : own || state === 'end' ? (v ? 'bg-amber-400' : 'bg-cyan-900') : 'bg-cyan-900';
        const text = shot[i] ? (v ? '명중' : '빗나감') : own && v ? '내 배' : '안 쏜 곳';
        const cls = `flex aspect-square items-center justify-center rounded text-xs ${look}`;
        return own ? (
          <span key={i} className={cls}>{shot[i] ? (v ? '✕' : '·') : ''}</span>
        ) : (
          <button key={i} type="button" className={`${cls} enabled:hover:bg-cyan-700`} disabled={state !== 'me' || shot[i]} aria-label={`${Math.floor(i / SEA) + 1}행 ${(i % SEA) + 1}열 ${text}`} onClick={() => fire(i)}>
            {shot[i] ? (v ? '✕' : '·') : ''}
          </button>
        );
      })}
    </div>
  );
  return (
    <Shell title="배 찾기" hint="바다에 숨은 배 네 척(4·3·3·2칸)을 봇보다 먼저 찾아요." stats={[record]}>
      <Say>{msg}</Say>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1"><p className="text-sm font-semibold">봇의 바다 (여기를 눌러요)</p>{board(bot, mine, false)}</div>
        <div className="space-y-1"><p className="text-sm font-semibold">내 바다</p>{board(me, his, true)}</div>
      </div>
      {state === 'place' && (
        <Row><Btn onClick={() => setMe(placeShips())}>배 다시 놓기</Btn><Btn kind="main" onClick={() => { setState('me'); setMsg('봇의 바다에서 한 칸을 고르세요.'); }}>시작</Btn></Row>
      )}
      {state === 'end' && (
        <Btn kind="main" className="w-full" onClick={() => { setBot(placeShips()); setMe(placeShips()); setMine(noShot()); setHis(noShot()); setState('place'); setMsg('내 배 위치가 마음에 들면 시작하세요.'); }}>새 판</Btn>
      )}
    </Shell>
  );
}

/* ----------------------------- 주사위 요트 ----------------------------- */
type Sheet = (number | null)[];
const roll5 = () => Array.from({ length: 5 }, () => rnd(6) + 1);
const totalOf = (s: Sheet) => {
  const up = s.slice(0, 6).reduce<number>((a, b) => a + (b ?? 0), 0);
  return s.reduce<number>((a, b) => a + (b ?? 0), 0) + (up >= 63 ? 35 : 0);
};
/** 봇: 고를 칸의 점수에서 그 칸의 평균 기대치를 뺀 값이 큰 쪽 */
const USUAL = [2, 5, 8, 12, 15, 18, 22, 8, 10, 9, 10, 4];
const bestBox = (d: number[], s: Sheet) => s.map((v, i) => (v === null ? yachtScore(d, i) - USUAL[i] : -999)).reduce((b, v, i, a) => (v > a[b] ? i : b), 0);
function botTurn(s: Sheet): { sheet: Sheet; dice: number[]; box: number } {
  let d = roll5();
  for (let r = 0; r < 2; r += 1) {
    const now = bestBox(d, s);
    if (now >= 8 && yachtScore(d, now) > 0) break;
    const count = [1, 2, 3, 4, 5, 6].map((n) => d.filter((x) => x === n).length);
    const n = count.reduce((b, v, i) => (v > count[b] || (v === count[b] && s[i] === null) ? i : b), 0) + 1;
    d = d.map((x) => (x === n ? x : rnd(6) + 1));
  }
  const box = bestBox(d, s);
  return { dice: d, box, sheet: s.map((v, i) => (i === box ? yachtScore(d, i) : v)) };
}
const empty = (): Sheet => Array(12).fill(null);
export function YachtDice() {
  const [me, setMe] = useState<Sheet>(empty);
  const [bot, setBot] = useState<Sheet>(empty);
  const [dice, setDice] = useState<number[]>([1, 2, 3, 4, 5]);
  const [keep, setKeep] = useState<boolean[]>(Array(5).fill(false));
  const [rolls, setRolls] = useState(0);
  const [msg, setMsg] = useState('주사위를 굴리세요. 한 차례에 세 번까지예요.');
  const [record, add] = useRecord('yacht-dice', '주사위 요트');
  const over = me.every((v) => v !== null);
  const roll = () => {
    setDice(dice.map((d, i) => (keep[i] && rolls ? d : rnd(6) + 1)));
    setRolls(rolls + 1);
    fx.whoosh();
    setMsg(rolls === 2 ? '이제 점수 칸을 고르세요.' : '남길 주사위를 누르거나 점수 칸을 고르세요.');
  };
  const choose = (k: number) => {
    const n = me.map((v, i) => (i === k ? yachtScore(dice, i) : v));
    const t = botTurn(bot);
    setMe(n);
    setBot(t.sheet);
    setRolls(0);
    setKeep(Array(5).fill(false));
    if (n.every((v) => v !== null)) {
      const a = totalOf(n);
      const b = totalOf(t.sheet);
      add(a > b ? 'w' : a < b ? 'l' : 'd');
      setMsg(`${a} 대 ${b}, ${a > b ? '이겼어요!' : a < b ? '졌어요.' : '비겼어요.'}`);
    } else setMsg(`봇은 ${t.dice.join(' ')}로 ${YACHT[t.box]} ${t.sheet[t.box]}점. 내 차례예요.`);
  };
  return (
    <Shell title="주사위 요트" hint="주사위 다섯 개로 열두 칸을 채워요. 1~6 칸의 합이 63점을 넘으면 35점을 더 받아요." stats={[record, `나 ${totalOf(me)}점`, `봇 ${totalOf(bot)}점`]}>
      <div className="flex justify-center gap-2">
        {dice.map((d, i) => (
          <button key={i} type="button" disabled={!rolls} aria-pressed={keep[i]} aria-label={`주사위 ${d}${keep[i] ? ' 남김' : ''}`} onClick={() => setKeep(keep.map((v, k) => (k === i ? !v : v)))} className={`h-14 w-14 rounded-xl text-4xl leading-none text-slate-950 ${!rolls ? 'bg-slate-500' : keep[i] ? 'bg-amber-400' : 'bg-slate-50'}`}>
            {'⚀⚁⚂⚃⚄⚅'[d - 1]}
          </button>
        ))}
      </div>
      <Say>{msg}</Say>
      {over ? (
        <Btn kind="main" className="w-full" onClick={() => { setMe(empty()); setBot(empty()); setMsg('주사위를 굴리세요.'); }}>새 판</Btn>
      ) : (
        <Btn kind="main" className="w-full" disabled={rolls >= 3} onClick={roll}>굴리기 ({3 - rolls}번 남음)</Btn>
      )}
      <div className="grid gap-1.5 sm:grid-cols-2">
        {YACHT.map((n, i) => (
          <button key={n} type="button" disabled={me[i] !== null || !rolls} onClick={() => choose(i)} className="flex min-h-11 items-center justify-between rounded-lg border border-slate-600 bg-slate-950 px-3 text-sm enabled:hover:border-amber-400 disabled:border-slate-800">
            <span>{i < 6 ? `${n}의 합` : n}</span>
            <span className="font-mono">
              <span className={me[i] === null ? 'text-slate-400' : 'font-bold text-amber-300'}>{me[i] ?? (rolls ? `(${yachtScore(dice, i)})` : '-')}</span>
              <span className="ml-3 text-sky-300">봇 {bot[i] ?? '-'}</span>
            </span>
          </button>
        ))}
      </div>
    </Shell>
  );
}
