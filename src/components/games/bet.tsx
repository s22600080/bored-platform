'use client';

import React, { useState } from 'react';
import { fx, vibrate } from '@/lib/feedback';
import { logResult } from '@/lib/gameStore';
import {
  DECK,
  HWATU,
  baccaratPlay,
  baccaratTotal,
  betRound,
  blackjackTotal,
  cardName,
  compareKeys,
  isGwang,
  pokerDiscard,
  pokerRank,
  seotdaJudge,
  seotdaRank,
  type Card,
  type Hwatu,
  type Table,
} from '@/lib/rules';
import { Box, Btn, Row, Say, Shell, pick, rnd, shuffle, useLater, useSaved, useTick } from './kit';

/* 콩: 게임 안에서만 쓰는 점수. 사거나 바꾸는 기능은 만들지 않는다. */
const START = 1000;
function useBeans(): [number, (d: number) => void, () => void] {
  const [n, set] = useSaved('beans', START);
  return [n, (d) => set((p) => Math.max(0, Math.round(p + d))), () => set(START)];
}
const beans = (n: number) => `${n.toLocaleString('ko-KR')}콩`;

function Notice({ chips, refill, idle }: { chips: number; refill: () => void; idle: boolean }) {
  return (
    <div className="space-y-3">
      {chips < 10 && idle && (
        <Box className="text-center">
          <p>콩이 다 떨어졌어요. 이 게임은 여기서 쉬어도 좋아요.</p>
          <Btn kind="main" className="mt-3" onClick={refill}>
            {beans(START)} 다시 받기
          </Btn>
        </Box>
      )}
      <p className="text-xs leading-relaxed text-slate-300">
        콩은 이 사이트 안에서만 쓰는 점수예요. 돈으로 사거나 돈으로 바꿀 수 없어요. 실제 도박 때문에 힘들다면 <a className="underline" href="tel:1336">1336</a>(도박문제 상담, 24시간)에 전화하세요.
      </p>
    </div>
  );
}
function result(slug: string, title: string, delta: number) {
  if (delta > 0) {
    fx.success();
    vibrate([15, 40, 15]);
  } else if (delta < 0) fx.fail();
  else fx.flip();
  logResult({ slug, title, kind: 'play', text: delta > 0 ? `${beans(delta)} 땀` : delta < 0 ? `${beans(-delta)} 잃음` : '본전' });
}
const signed = (n: number) => (n > 0 ? `+${beans(n)}` : n < 0 ? `-${beans(-n)}` : '본전');

function BetPicker({ chips, bet, setBet, disabled }: { chips: number; bet: number; setBet: (n: number) => void; disabled?: boolean }) {
  return (
    <Row>
      <span className="text-sm text-slate-300">걸 콩</span>
      {[10, 50, 100, 300].map((n) => (
        <Btn key={n} kind={bet === n ? 'on' : 'sub'} aria-pressed={bet === n} disabled={disabled || chips < n} onClick={() => setBet(n)}>
          {n}
        </Btn>
      ))}
    </Row>
  );
}

/* ----------------------------- 카드 그림 ----------------------------- */
function PlayingCard({ c, hidden, on, onClick }: { c: Card; hidden?: boolean; on?: boolean; onClick?: () => void }) {
  const red = c.s === 1 || c.s === 2;
  const look = `flex h-20 w-14 flex-col items-center justify-center rounded-lg border-2 text-lg font-bold ${
    hidden ? 'border-slate-500 bg-[repeating-linear-gradient(45deg,#403a66_0_6px,#2b2650_6px_12px)] text-transparent' : `border-slate-300 bg-slate-50 ${red ? 'text-rose-700' : 'text-slate-950'}`
  } ${on ? '-translate-y-2 outline-3 outline-amber-400' : ''}`;
  const text = hidden ? '뒤집힌 카드' : cardName(c);
  if (onClick)
    return (
      <button type="button" className={look} aria-pressed={on} aria-label={`${text} 바꾸기`} onClick={onClick}>
        {text}
      </button>
    );
  return (
    <span className={look} role="img" aria-label={text}>
      {hidden ? '' : text}
    </span>
  );
}
const MONTH = ['', '솔', '매화', '벚꽃', '등나무', '난초', '모란', '싸리', '달', '국화', '단풍'];
const TINT = ['', '#2f9e5b', '#e8648c', '#ff9ec4', '#6b5bd6', '#4d8be0', '#d9365e', '#b5443a', '#e9c84a', '#f0a92e', '#e2622f'];
function HwatuCard({ c, hidden }: { c: Hwatu; hidden?: boolean }) {
  if (hidden) return <span role="img" aria-label="뒤집힌 패" className="h-24 w-15 rounded-md border-4 border-rose-900 bg-rose-700" />;
  const kind = isGwang(c) ? '광' : c.a || c.m === 8 ? '열끗' : '띠';
  return (
    <span role="img" aria-label={`${c.m}월 ${MONTH[c.m]} ${kind}`} className="flex h-24 w-15 flex-col items-center justify-between rounded-md border-4 border-rose-800 bg-slate-50 py-1 text-slate-950">
      <span className="text-xs font-bold">{c.m}월</span>
      <svg viewBox="0 0 30 30" className="h-9 w-9" aria-hidden="true">
        {kind === '띠' && <rect x="11" y="1" width="8" height="28" fill="#d9365e" />}
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="15" cy="8" rx="4" ry="6" fill={TINT[c.m]} transform={`rotate(${r} 15 15)`} />
        ))}
        <circle cx="15" cy="15" r="3" fill={kind === '광' ? '#ffd23f' : '#fff'} />
      </svg>
      <span className={`rounded px-1 text-[11px] font-bold ${kind === '광' ? 'bg-amber-400' : ''}`}>{kind}</span>
    </span>
  );
}
function Hand({ name, note, children }: { name: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-950/70 p-3">
      <p className="mb-2 flex justify-between gap-2 text-sm font-semibold">
        <span>{name}</span>
        <span className="text-amber-300">{note}</span>
      </p>
      <div className="flex min-h-20 flex-wrap gap-2">{children}</div>
    </div>
  );
}

/* ----------------------- 판돈 게임 공통: 베팅 버튼 ----------------------- */
function BetButtons({ t, act, die }: { t: Table; act: (a: 'check' | 'half' | 'call') => void; die: () => void }) {
  return (
    <Row className="justify-center">
      <Btn onClick={die}>다이 (접기)</Btn>
      {t.toCall > 0 ? (
        <Btn kind="main" onClick={() => act('call')}>
          콜 ({t.toCall}콩 내기)
        </Btn>
      ) : (
        <>
          <Btn kind="main" onClick={() => act('check')}>
            그대로
          </Btn>
          <Btn kind="act" disabled={t.chips < 1} onClick={() => act('half')}>
            하프 ({Math.min(Math.max(1, Math.floor(t.pot / 2)), t.chips)}콩 올리기)
          </Btn>
        </>
      )}
    </Row>
  );
}
const ANTE = 10;

/* ----------------------------- 섯다 ----------------------------- */
const SBOTS = ['봇 만수', '봇 순자'];
export function Seotda() {
  const [chips, add, refill] = useBeans();
  const [t, setT] = useState<Table | null>(null);
  const [hands, setHands] = useState<Hwatu[][]>([]);
  const [step, setStep] = useState<0 | 1 | 2>(0); // 0 대기/끝, 1 첫 장, 2 두 장
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('패를 돌리면 시작해요.');
  const [paid, setPaid] = useState(0);

  const deal = (pot = 0, already = 0) => {
    const fresh = pot === 0;
    const d = shuffle(HWATU);
    const ante = fresh ? ANTE : 0;
    if (fresh) add(-ante);
    setHands([d.slice(0, 2), d.slice(2, 4), d.slice(4, 6)]);
    setT({ pot: fresh ? ANTE * 3 : pot, chips: chips - ante, out: [false, false], toCall: 0, log: '' });
    setPaid(already + ante);
    setStep(1);
    setOpen(false);
    setMsg(fresh ? `한 사람당 ${ANTE}콩씩 냈어요. 첫 장을 보고 정하세요.` : '재경기! 판돈은 그대로 두고 다시 돌렸어요.');
    fx.flip();
  };
  const finish = (win: number, text: string, cost: number) => {
    if (win) add(win);
    setMsg(`${text} (${signed(win - cost)})`);
    result('seotda', '섯다', win - cost);
    setStep(0);
    setOpen(true);
  };
  const strength = (h: Hwatu[], s: number) => {
    if (s === 1) return h[0].a && [1, 3, 8].includes(h[0].m) ? 0.65 : h[0].m === 10 || h[0].m === 1 ? 0.55 : 0.42;
    const v = seotdaRank(h).score;
    return v >= 800 ? 0.95 : v >= 650 ? 0.75 : v >= 7 ? 0.55 : v >= 4 ? 0.4 : 0.18;
  };
  const act = (a: 'check' | 'half' | 'call') => {
    if (!t) return;
    const n = betRound(t, a, [strength(hands[1], step), strength(hands[2], step)], SBOTS, Math.random);
    const cost = paid + (t.chips - n.chips);
    if (n.chips !== t.chips) add(n.chips - t.chips);
    setPaid(cost);
    setT(n);
    if (n.toCall) return setMsg(n.log);
    if (n.out.every(Boolean)) return finish(n.pot, `${n.log} 모두 접어서 이겼어요!`, cost);
    if (step === 1) {
      setStep(2);
      setMsg(`${n.log} 두 번째 장이 나왔어요.`);
      fx.flip();
      return;
    }
    const alive = [0, 1, 2].filter((i) => i === 0 || !n.out[i - 1]);
    const r = seotdaJudge(alive.map((i) => hands[i]));
    if (r.redraw) return deal(n.pot, cost);
    const winners = r.winners.map((i) => alive[i]);
    const share = winners.includes(0) ? Math.floor(n.pot / winners.length) : 0;
    const who = winners.map((i) => (i ? SBOTS[i - 1] : '나')).join(', ');
    finish(share, `${who} 승리! ${seotdaRank(hands[winners[0]]).name}`, cost);
  };
  const die = () => finish(0, '접었어요.', paid);
  return (
    <Shell title="섯다" hint="화투 두 장으로 족보를 겨뤄요. 봇 두 명과 붙습니다." stats={[`내 콩 ${beans(chips)}`, t && step > 0 && `판돈 ${beans(t.pot)}`]}>
      {hands.length > 0 && (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Hand key={i} name={SBOTS[i - 1]} note={t?.out[i - 1] ? '다이' : open ? seotdaRank(hands[i]).name : ''}>
              {hands[i].slice(0, step === 1 ? 1 : 2).map((c) => (
                <HwatuCard key={`${c.m}${c.a}`} c={c} hidden={!open} />
              ))}
            </Hand>
          ))}
          <Hand name="나" note={step === 1 ? '한 장 더 남음' : seotdaRank(hands[0]).name}>
            {hands[0].slice(0, step === 1 ? 1 : 2).map((c) => (
              <HwatuCard key={`${c.m}${c.a}`} c={c} />
            ))}
          </Hand>
        </div>
      )}
      <Say>{msg}</Say>
      {step > 0 && t ? (
        <BetButtons t={t} act={act} die={die} />
      ) : (
        <Row className="justify-center">
          <Btn kind="main" disabled={chips < ANTE} onClick={() => deal()}>
            {hands.length ? '한 판 더' : '패 돌리기'} (기본 {ANTE}콩)
          </Btn>
        </Row>
      )}
      <details className="rounded-xl bg-slate-950/70 p-3 text-sm text-slate-300">
        <summary className="cursor-pointer font-semibold text-slate-100">족보 보기</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>38광땡 &gt; 13·18광땡 &gt; 장땡(10·10) &gt; 9땡 … 1땡</li>
          <li>알리(1·2) &gt; 독사(1·4) &gt; 구삥(1·9) &gt; 장삥(1·10) &gt; 장사(4·10) &gt; 세륙(4·6)</li>
          <li>갑오(9끗) &gt; 8끗 … 1끗 &gt; 망통(0끗)</li>
          <li>암행어사(4·7 열끗)는 13·18광땡을, 땡잡이(3광·7 열끗)는 1~9땡을 잡아요.</li>
          <li>구사(4·9)는 가장 높은 패가 알리 이하일 때, 멍텅구리 구사(열끗 4·9)는 장땡 이하일 때 재경기예요.</li>
        </ul>
        <p className="mt-2">지역마다 규칙이 조금씩 달라요. 여기서는 위 규칙을 씁니다.</p>
      </details>
      <Notice chips={chips} refill={refill} idle={step === 0} />
    </Shell>
  );
}

/* ----------------------------- 파이브 카드 포커 ----------------------------- */
const PBOTS = ['봇 하트', '봇 클로버'];
export function DrawPoker() {
  const [chips, add, refill] = useBeans();
  const [t, setT] = useState<Table | null>(null);
  const [hands, setHands] = useState<Card[][]>([]);
  const [deck, setDeck] = useState<Card[]>([]);
  const [step, setStep] = useState<'idle' | 'bet1' | 'draw' | 'bet2'>('idle');
  const [marks, setMarks] = useState<number[]>([]);
  const [paid, setPaid] = useState(0);
  const [msg, setMsg] = useState('다섯 장을 받고, 한 번 바꿀 수 있어요.');
  const deal = () => {
    const d = shuffle(DECK);
    add(-ANTE);
    setPaid(ANTE);
    setHands([d.slice(0, 5), d.slice(5, 10), d.slice(10, 15)]);
    setDeck(d.slice(15));
    setT({ pot: ANTE * 3, chips: chips - ANTE, out: [false, false], toCall: 0, log: '' });
    setMarks([]);
    setStep('bet1');
    setMsg('카드를 바꾸기 전, 첫 베팅이에요.');
    fx.flip();
  };
  const finish = (win: number, text: string, cost: number) => {
    if (win) add(win);
    setMsg(`${text} (${signed(win - cost)})`);
    result('five-card-poker', '파이브 카드 포커', win - cost);
    setStep('idle');
  };
  const strength = (h: Card[]) => [0.3, 0.52, 0.74, 0.86, 0.93, 0.95, 0.98, 1, 1][pokerRank(h).key[0]];
  const act = (a: 'check' | 'half' | 'call') => {
    if (!t) return;
    const n = betRound(t, a, [strength(hands[1]), strength(hands[2])], PBOTS, Math.random);
    const cost = paid + (t.chips - n.chips);
    if (n.chips !== t.chips) add(n.chips - t.chips);
    setPaid(cost);
    setT(n);
    if (n.toCall) return setMsg(n.log);
    if (n.out.every(Boolean)) return finish(n.pot, `${n.log} 모두 접어서 이겼어요!`, cost);
    if (step === 'bet1') {
      setStep('draw');
      return setMsg(`${n.log} 바꿀 카드를 누르세요.`);
    }
    const alive = [0, 1, 2].filter((i) => i === 0 || !n.out[i - 1]);
    const top = alive.reduce((x, i) => (compareKeys(pokerRank(hands[i]).key, pokerRank(hands[x]).key) > 0 ? i : x));
    const winners = alive.filter((i) => compareKeys(pokerRank(hands[i]).key, pokerRank(hands[top]).key) === 0);
    finish(winners.includes(0) ? Math.floor(n.pot / winners.length) : 0, `${winners.map((i) => (i ? PBOTS[i - 1] : '나')).join(', ')} 승리! ${pokerRank(hands[top]).name}`, cost);
  };
  const draw = () => {
    const d = [...deck];
    const swap = (h: Card[], idx: number[]) => h.map((c, i) => (idx.includes(i) ? (d.shift() as Card) : c));
    const next = [swap(hands[0], marks), ...[1, 2].map((i) => swap(hands[i], pokerDiscard(hands[i])))];
    setHands(next);
    setDeck(d);
    setMarks([]);
    setStep('bet2');
    setMsg('카드를 바꿨어요. 마지막 베팅이에요.');
    fx.flip();
  };
  const playing = step !== 'idle';
  return (
    <Shell title="파이브 카드 포커" hint="다섯 장으로 족보를 만들어 봇 두 명과 겨뤄요." stats={[`내 콩 ${beans(chips)}`, playing && t && `판돈 ${beans(t.pot)}`]}>
      {hands.length > 0 &&
        [1, 2, 0].map((i) => (
          <Hand key={i} name={i ? PBOTS[i - 1] : '나'} note={i && t?.out[i - 1] ? '다이' : !i || !playing ? pokerRank(hands[i]).name : ''}>
            {hands[i].map((c, k) => (
              <PlayingCard
                key={`${c.s}-${c.n}`}
                c={c}
                hidden={i > 0 && playing}
                on={!i && marks.includes(k)}
                onClick={!i && step === 'draw' ? () => setMarks((m) => (m.includes(k) ? m.filter((x) => x !== k) : [...m, k])) : undefined}
              />
            ))}
          </Hand>
        ))}
      <Say>{msg}</Say>
      {step === 'draw' ? (
        <Row className="justify-center">
          <Btn kind="main" onClick={draw}>
            {marks.length ? `${marks.length}장 바꾸기` : '안 바꾸기'}
          </Btn>
        </Row>
      ) : playing && t ? (
        <BetButtons t={t} act={act} die={() => finish(0, '접었어요.', paid)} />
      ) : (
        <Row className="justify-center">
          <Btn kind="main" disabled={chips < ANTE} onClick={deal}>
            카드 받기 (기본 {ANTE}콩)
          </Btn>
        </Row>
      )}
      <Notice chips={chips} refill={refill} idle={!playing} />
    </Shell>
  );
}

/* ----------------------------- 인디언 포커 ----------------------------- */
export function IndianPoker() {
  const [chips, add, refill] = useBeans();
  const [t, setT] = useState<Table | null>(null);
  const [cards, setCards] = useState<number[]>([1, 1]);
  const [live, setLive] = useState(false);
  const [paid, setPaid] = useState(0);
  const [msg, setMsg] = useState('내 카드만 안 보여요. 봇의 카드를 보고 정하세요.');
  const deal = () => {
    add(-ANTE);
    setPaid(ANTE);
    const d = shuffle(Array.from({ length: 20 }, (_, i) => (i % 10) + 1));
    setCards([d[0], d[1]]);
    setT({ pot: ANTE * 2, chips: chips - ANTE, out: [false], toCall: 0, log: '' });
    setLive(true);
    setMsg('봇도 자기 카드는 못 봐요. 내 카드를 보고 있어요.');
    fx.flip();
  };
  const finish = (win: number, text: string, cost: number) => {
    if (win) add(win);
    setMsg(`${text} (${signed(win - cost)})`);
    result('indian-poker', '인디언 포커', win - cost);
    setLive(false);
  };
  const act = (a: 'check' | 'half' | 'call') => {
    if (!t) return;
    const n = betRound(t, a, [(11 - cards[0]) / 10], ['봇'], Math.random); // 봇은 내 카드가 낮을수록 자신 있다
    const cost = paid + (t.chips - n.chips);
    if (n.chips !== t.chips) add(n.chips - t.chips);
    setPaid(cost);
    setT(n);
    if (n.toCall) return setMsg(n.log);
    if (n.out[0]) return finish(n.pot, '봇이 접었어요. 이겼어요!', cost);
    const [me, bot] = cards;
    finish(me > bot ? n.pot : me === bot ? Math.floor(n.pot / 2) : 0, me > bot ? '내 카드가 더 높아요!' : me === bot ? '비겼어요.' : '봇의 카드가 더 높아요.', cost);
  };
  const big = 'flex h-32 w-24 items-center justify-center rounded-xl border-4 text-5xl font-bold';
  return (
    <Shell title="인디언 포커" hint="1부터 10까지 카드 한 장. 상대 카드만 보고 눈치로 겨뤄요." stats={[`내 콩 ${beans(chips)}`, live && t && `판돈 ${beans(t.pot)}`]}>
      {t && (
        <div className="flex justify-center gap-8 text-center text-sm">
          {['나', '봇'].map((n, i) => (
            <div key={n} className="space-y-2">
              <div className={`${big} ${live && !i ? 'border-slate-500 bg-slate-700 text-slate-200' : 'border-amber-400 bg-slate-50 text-slate-950'}`}>{live && !i ? '?' : cards[i]}</div>
              {n}
            </div>
          ))}
        </div>
      )}
      <Say>{msg}</Say>
      {live && t ? (
        <BetButtons t={t} act={act} die={() => finish(0, `접었어요. 내 카드는 ${cards[0]}이었어요.`, paid)} />
      ) : (
        <Row className="justify-center">
          <Btn kind="main" disabled={chips < ANTE} onClick={deal}>
            카드 붙이기 (기본 {ANTE}콩)
          </Btn>
        </Row>
      )}
      <Notice chips={chips} refill={refill} idle={!live} />
    </Shell>
  );
}

/* ----------------------------- 블랙잭 ----------------------------- */
export function Blackjack() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(50);
  const [stake, setStake] = useState(0);
  const [deck, setDeck] = useState<Card[]>([]);
  const [me, setMe] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [live, setLive] = useState(false);
  const [msg, setMsg] = useState('21에 가깝게, 21은 넘지 않게!');
  const finish = (win: number, text: string, cost: number) => {
    if (win) add(win);
    setLive(false);
    setMsg(`${text} (${signed(win - cost)})`);
    result('blackjack', '블랙잭', win - cost);
  };
  const deal = () => {
    const d = shuffle(DECK);
    const m = [d[0], d[1]];
    const b = [d[2], d[3]];
    add(-bet);
    setStake(bet);
    setMe(m);
    setDealer(b);
    setDeck(d.slice(4));
    setLive(true);
    setMsg('한 장 더 받을까요, 멈출까요?');
    const bj = blackjackTotal(m).total === 21;
    const dj = blackjackTotal(b).total === 21;
    if (bj || dj) finish(bj && dj ? bet : bj ? Math.floor(bet * 2.5) : 0, bj && dj ? '둘 다 블랙잭! 비겼어요.' : bj ? '블랙잭! 1.5배를 땄어요.' : '딜러 봇이 블랙잭이에요.', bet);
  };
  const stand = (hand: Card[], rest: Card[], cost: number) => {
    const d = [...dealer];
    const r = [...rest];
    while (blackjackTotal(d).total < 17) d.push(r.shift() as Card);
    setDealer(d);
    const x = blackjackTotal(hand).total;
    const y = blackjackTotal(d).total;
    if (y > 21) return finish(cost * 2, `딜러 봇이 ${y}로 넘었어요!`, cost);
    finish(x > y ? cost * 2 : x === y ? cost : 0, x > y ? `${x} 대 ${y}, 이겼어요!` : x === y ? `${x}로 비겼어요.` : `${x} 대 ${y}, 졌어요.`, cost);
  };
  const hit = (double: boolean) => {
    const h = [...me, deck[0]];
    const rest = deck.slice(1);
    const cost = double ? stake * 2 : stake;
    if (double) add(-stake);
    setMe(h);
    setDeck(rest);
    setStake(cost);
    fx.flip();
    const n = blackjackTotal(h).total;
    if (n > 21) return finish(0, `${n}로 넘어 버렸어요.`, cost);
    if (double || n === 21) stand(h, rest, cost);
  };
  return (
    <Shell title="블랙잭" hint="딜러 봇은 17 이상이 될 때까지 받아요. A는 1 또는 11, 그림 카드는 10이에요." stats={[`내 콩 ${beans(chips)}`, live && `건 콩 ${beans(stake)}`]}>
      {me.length > 0 && (
        <div className="space-y-3">
          <Hand name="딜러 봇" note={live ? '?' : `${blackjackTotal(dealer).total}`}>
            {dealer.map((c, i) => (
              <PlayingCard key={`${c.s}-${c.n}`} c={c} hidden={live && i === 1} />
            ))}
          </Hand>
          <Hand name="나" note={`${blackjackTotal(me).total}`}>
            {me.map((c) => (
              <PlayingCard key={`${c.s}-${c.n}`} c={c} />
            ))}
          </Hand>
        </div>
      )}
      <Say>{msg}</Say>
      {live ? (
        <Row className="justify-center">
          <Btn kind="main" onClick={() => hit(false)}>한 장 더</Btn>
          <Btn onClick={() => stand(me, deck, stake)}>멈추기</Btn>
          {me.length === 2 && (
            <Btn kind="act" disabled={chips < stake} onClick={() => hit(true)}>
              두 배 걸고 딱 한 장
            </Btn>
          )}
        </Row>
      ) : (
        <Row className="justify-center">
          <BetPicker chips={chips} bet={bet} setBet={setBet} />
          <Btn kind="main" disabled={chips < bet} onClick={deal}>카드 받기</Btn>
        </Row>
      )}
      <Notice chips={chips} refill={refill} idle={!live} />
    </Shell>
  );
}

/* ----------------------------- 바카라 ----------------------------- */
export function Baccarat() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(50);
  const [r, setR] = useState<ReturnType<typeof baccaratPlay> | null>(null);
  const [road, setRoad] = useState<string[]>([]);
  const [msg, setMsg] = useState('플레이어와 뱅커 중 끝자리 합이 9에 가까운 쪽을 맞혀요.');
  const go = (side: 'player' | 'banker' | 'tie') => {
    const x = baccaratPlay(shuffle(DECK));
    const win = side === x.winner ? (side === 'tie' ? bet * 9 : side === 'banker' ? Math.floor(bet * 1.95) : bet * 2) : x.winner === 'tie' ? bet : 0;
    add(win - bet);
    setR(x);
    const name = { player: '플레이어', banker: '뱅커', tie: '타이' }[x.winner];
    setRoad((p) => [...p, name[0]].slice(-20));
    setMsg(`${name}! (${signed(win - bet)})`);
    result('baccarat', '바카라', win - bet);
  };
  return (
    <Shell title="바카라" hint="결과만 맞히면 돼요. 세 번째 카드는 규칙대로 저절로 나와요." stats={[`내 콩 ${beans(chips)}`, road.length > 0 && road.join(' ')]}>
      {r &&
        (['player', 'banker'] as const).map((k) => (
          <Hand key={k} name={k === 'player' ? '플레이어' : '뱅커'} note={`${baccaratTotal(r[k])}`}>
            {r[k].map((c) => (
              <PlayingCard key={`${c.s}-${c.n}`} c={c} />
            ))}
          </Hand>
        ))}
      <Say>{msg}</Say>
      <BetPicker chips={chips} bet={bet} setBet={setBet} />
      <Row>
        <Btn kind="act" disabled={chips < bet} onClick={() => go('player')}>플레이어 (2배)</Btn>
        <Btn kind="main" disabled={chips < bet} onClick={() => go('banker')}>뱅커 (1.95배)</Btn>
        <Btn disabled={chips < bet} onClick={() => go('tie')}>타이 (9배)</Btn>
      </Row>
      <Notice chips={chips} refill={refill} idle />
    </Shell>
  );
}

/* ----------------------------- 홀짝 ----------------------------- */
export function OddEven() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(50);
  const [role, setRole] = useState<'guess' | 'hide'>('guess');
  const [marbles, setMarbles] = useState<number | null>(null);
  const [msg, setMsg] = useState('봇이 구슬을 쥐었어요. 홀일까요, 짝일까요?');
  const end = (n: number, win: boolean, text: string) => {
    add(win ? bet : -bet);
    setMarbles(n);
    setMsg(`${text} ${win ? '이겼어요!' : '졌어요.'} (${signed(win ? bet : -bet)})`);
    result('odd-even', '홀짝', win ? bet : -bet);
  };
  const guess = (odd: boolean) => {
    const n = rnd(10) + 1;
    end(n, (n % 2 === 1) === odd, `구슬은 ${n}개, ${n % 2 ? '홀' : '짝'}!`);
    setRole('hide');
  };
  const hide = (n: number) => {
    const odd = Math.random() < 0.5;
    end(n, (n % 2 === 1) !== odd, `봇은 ${odd ? '홀' : '짝'}을 불렀어요. 구슬은 ${n}개.`);
    setRole('guess');
  };
  return (
    <Shell title="구슬 홀짝" hint="번갈아 가며 구슬을 쥐고 맞혀요." stats={[`내 콩 ${beans(chips)}`, role === 'guess' ? '내가 맞힐 차례' : '내가 쥘 차례']}>
      <div className="flex min-h-24 flex-wrap items-center justify-center gap-2 rounded-xl bg-slate-950/70 p-4" aria-hidden="true">
        {marbles === null ? <span className="text-5xl">✊</span> : Array.from({ length: marbles }, (_, i) => <span key={i} className="h-7 w-7 rounded-full" style={{ background: `radial-gradient(circle at 30% 30%, #fff, hsl(${i * 47} 80% 60%) 45%)` }} />)}
      </div>
      <Say>{msg}</Say>
      <BetPicker chips={chips} bet={bet} setBet={setBet} />
      {role === 'guess' ? (
        <Row>
          <Btn kind="main" disabled={chips < bet} onClick={() => guess(true)}>홀</Btn>
          <Btn kind="act" disabled={chips < bet} onClick={() => guess(false)}>짝</Btn>
        </Row>
      ) : (
        <div className="space-y-2">
          <p className="text-sm">구슬을 몇 개 쥘까요? 봇이 맞혀 볼 거예요.</p>
          <Row>
            {Array.from({ length: 10 }, (_, i) => (
              <Btn key={i} disabled={chips < bet} onClick={() => hide(i + 1)}>{i + 1}</Btn>
            ))}
          </Row>
        </div>
      )}
      <Notice chips={chips} refill={refill} idle />
    </Shell>
  );
}

/* ----------------------------- 하이로우 ----------------------------- */
const hiloPay = (c: Card, high: boolean) => {
  const n = high ? 14 - c.n : c.n - 2;
  return n ? Math.max(1, Math.floor((11.6 / n) * 100) / 100) : 0;
};
export function HighLow() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(50);
  const [card, setCard] = useState<Card>(() => pick(DECK.filter((c) => c.n > 4 && c.n < 12)));
  const [pot, setPot] = useState(0);
  const [streak, setStreak] = useState(0);
  const [stake, setStake] = useState(0);
  const [msg, setMsg] = useState('다음 카드가 더 높을까요, 낮을까요?');
  const go = (high: boolean) => {
    const base = pot || bet;
    if (!pot) {
      add(-bet);
      setStake(bet);
    }
    const next = pick(DECK.filter((c) => c.n !== card.n));
    const ok = next.n > card.n === high;
    setCard(next);
    if (ok) {
      setPot(Math.floor(base * hiloPay(card, high)));
      setStreak((s) => s + 1);
      setMsg(`${cardName(next)}! 맞혔어요. 더 갈까요, 챙길까요?`);
      fx.ding(300);
    } else {
      setMsg(`${cardName(next)}… 틀렸어요. (${signed(-(pot ? stake : bet))})`);
      result('high-low', '하이로우', -(pot ? stake : bet));
      setPot(0);
      setStreak(0);
    }
  };
  const take = () => {
    add(pot);
    setMsg(`${beans(pot)}을 챙겼어요. (${signed(pot - stake)})`);
    result('high-low', '하이로우', pot - stake);
    setPot(0);
    setStreak(0);
  };
  return (
    <Shell title="하이로우" hint="맞힐 때마다 콩이 불어나요. 틀리면 건 콩을 모두 잃으니 적당할 때 챙기세요. 같은 숫자는 나오지 않아요." stats={[`내 콩 ${beans(chips)}`, pot > 0 && `쌓인 콩 ${beans(pot)}`, streak > 0 && `${streak}연속`]}>
      <div className="flex justify-center">
        <PlayingCard c={card} />
      </div>
      <Say>{msg}</Say>
      {!pot && <BetPicker chips={chips} bet={bet} setBet={setBet} />}
      <Row className="justify-center">
        {[true, false].map((high) => (
          <Btn key={String(high)} kind={high ? 'main' : 'act'} disabled={!hiloPay(card, high) || (!pot && chips < bet)} onClick={() => go(high)}>
            {high ? '높다' : '낮다'} {hiloPay(card, high) ? `(×${hiloPay(card, high)})` : '(없음)'}
          </Btn>
        ))}
        {pot > 0 && <Btn onClick={take}>{beans(pot)} 챙기기</Btn>}
      </Row>
      <Notice chips={chips} refill={refill} idle={!pot} />
    </Shell>
  );
}

/* ----------------------------- 슬롯머신 ----------------------------- */
const REEL = ['🍒', '🍒', '🍒', '🍒', '🍋', '🍋', '🍋', '🔔', '🔔', '💎'];
const SLOT_PAY: Record<string, number> = { '🍒': 4, '🍋': 7, '🔔': 20, '💎': 80 };
export function Slots() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(10);
  const [face, setFace] = useState(['🍒', '🍋', '🔔']);
  const [spin, setSpin] = useState(0); // 아직 도는 릴 수
  const [goal, setGoal] = useState<string[]>([]);
  const [msg, setMsg] = useState('세 칸이 같으면 이겨요.');
  useTick(
    () => {
      setFace((f) => f.map((x, i) => (i >= 3 - spin ? pick(REEL) : goal[i])));
    },
    spin ? 80 : null
  );
  const later = useLater();
  const go = () => {
    const g = [pick(REEL), pick(REEL), pick(REEL)];
    const cherries = g.filter((x) => x === '🍒').length;
    const mult = g[0] === g[1] && g[1] === g[2] ? SLOT_PAY[g[0]] : cherries === 2 ? 1 : 0;
    add(-bet);
    setGoal(g);
    setSpin(3);
    setMsg('돌아가는 중…');
    [2, 1].forEach((n, i) => later(() => { setSpin(n); fx.tick(20 + i * 20); }, 600 + i * 450));
    later(() => {
      setSpin(0);
      setFace(g);
      if (mult) add(bet * mult);
      setMsg(`${mult > 1 ? `${mult}배 당첨!` : mult ? '체리 두 개, 본전!' : '꽝!'} (${signed(bet * mult - bet)})`);
      result('slot-machine', '슬롯머신', bet * mult - bet);
    }, 1550);
  };
  return (
    <Shell title="슬롯머신" hint="당첨 확률을 그대로 공개해요. 오래 돌릴수록 콩은 줄어들게 되어 있어요." stats={[`내 콩 ${beans(chips)}`]}>
      <div className="flex justify-center gap-3" aria-hidden="true">
        {face.map((x, i) => (
          <span key={i} className="flex h-24 w-20 items-center justify-center rounded-xl border-4 border-amber-400 bg-slate-50 text-5xl">{x}</span>
        ))}
      </div>
      <Say>{msg}</Say>
      <BetPicker chips={chips} bet={bet} setBet={setBet} disabled={spin > 0} />
      <Btn kind="main" className="w-full" disabled={spin > 0 || chips < bet} onClick={go}>돌리기</Btn>
      <Box>
        <p>🍒🍒🍒 4배 (6.4%) · 🍋🍋🍋 7배 (2.7%) · 🔔🔔🔔 20배 (0.8%) · 💎💎💎 80배 (0.1%) · 🍒 두 개 본전 (28.8%)</p>
        <p className="mt-1 text-slate-300">평균하면 100콩을 걸 때 약 97콩이 돌아와요.</p>
      </Box>
      <Notice chips={chips} refill={refill} idle={!spin} />
    </Shell>
  );
}

/* ----------------------------- 룰렛 ----------------------------- */
const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const SPOTS: { name: string; pay: number; hit: (n: number) => boolean }[] = [
  { name: '빨강', pay: 2, hit: (n) => RED.includes(n) },
  { name: '검정', pay: 2, hit: (n) => n > 0 && !RED.includes(n) },
  { name: '홀', pay: 2, hit: (n) => n % 2 === 1 },
  { name: '짝', pay: 2, hit: (n) => n > 0 && n % 2 === 0 },
  { name: '1~12', pay: 3, hit: (n) => n >= 1 && n <= 12 },
  { name: '13~24', pay: 3, hit: (n) => n >= 13 && n <= 24 },
  { name: '25~36', pay: 3, hit: (n) => n >= 25 },
];
export function Roulette() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(50);
  const [spot, setSpot] = useState(0);
  const [num, setNum] = useState(7);
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('어디에 걸지 고르고 돌리세요.');
  const later = useLater();
  const choice = spot < SPOTS.length ? SPOTS[spot] : { name: `숫자 ${num}`, pay: 36, hit: (n: number) => n === num };
  const go = () => {
    const i = rnd(37);
    const n = WHEEL[i];
    add(-bet);
    setBusy(true);
    setMsg('공이 돌고 있어요…');
    setTurn((t) => Math.ceil(t / 360) * 360 + 1440 - (i * 360) / 37);
    fx.whoosh();
    later(() => {
      const win = choice.hit(n) ? bet * choice.pay : 0;
      if (win) add(win);
      setBusy(false);
      setMsg(`${n} ${n === 0 ? '초록' : RED.includes(n) ? '빨강' : '검정'}! (${signed(win - bet)})`);
      result('roulette', '룰렛', win - bet);
    }, 2600);
  };
  return (
    <Shell title="룰렛" hint="0부터 36까지. 숫자 하나를 맞히면 36배예요." stats={[`내 콩 ${beans(chips)}`, `고른 곳: ${choice.name} (${choice.pay}배)`]}>
      <div className="relative mx-auto w-56">
        <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 text-2xl text-amber-300" aria-hidden="true">▼</span>
        <svg viewBox="-50 -50 100 100" role="img" aria-label="룰렛 판" style={{ transform: `rotate(${turn}deg)`, transition: 'transform 2.5s cubic-bezier(.1,.7,.1,1)' }}>
          {WHEEL.map((n, i) => (
            <g key={n} transform={`rotate(${(i * 360) / 37})`}>
              <path d="M0 0 L-4.1 -48 A48 48 0 0 1 4.1 -48 Z" fill={n === 0 ? '#1f8a55' : RED.includes(n) ? '#c22b52' : '#15122b'} stroke="#ffd23f" strokeWidth=".3" />
              <text y="-41" textAnchor="middle" fontSize="4.6" fill="#fff">{n}</text>
            </g>
          ))}
          <circle r="16" fill="#ffd23f" />
        </svg>
      </div>
      <Say>{msg}</Say>
      <Row>
        {SPOTS.map((s, i) => (
          <Btn key={s.name} kind={spot === i ? 'on' : 'sub'} aria-pressed={spot === i} disabled={busy} onClick={() => setSpot(i)}>{s.name}</Btn>
        ))}
        <label className="flex items-center gap-2 text-sm">
          숫자
          <select
            className="min-h-11 rounded-xl border-2 border-slate-600 bg-slate-950 px-2"
            value={num}
            disabled={busy}
            onChange={(e) => {
              setNum(Number(e.target.value));
              setSpot(SPOTS.length);
            }}
          >
            {Array.from({ length: 37 }, (_, i) => <option key={i}>{i}</option>)}
          </select>
        </label>
      </Row>
      <BetPicker chips={chips} bet={bet} setBet={setBet} disabled={busy} />
      <Btn kind="main" className="w-full" disabled={busy || chips < bet} onClick={go}>돌리기</Btn>
      <Notice chips={chips} refill={refill} idle={!busy} />
    </Shell>
  );
}

/* ----------------------------- 동물 경주 ----------------------------- */
const RUNNERS = [
  { e: '🐢', n: '거북이', w: 0.1, pay: 9 },
  { e: '🐇', n: '토끼', w: 0.3, pay: 3 },
  { e: '🐎', n: '말', w: 0.35, pay: 2.6 },
  { e: '🐖', n: '돼지', w: 0.15, pay: 6 },
  { e: '🐓', n: '닭', w: 0.1, pay: 9 },
];
export function AnimalRace() {
  const [chips, add, refill] = useBeans();
  const [bet, setBet] = useState(50);
  const [mine, setMine] = useState(1);
  const [pos, setPos] = useState([0, 0, 0, 0, 0]);
  const [winner, setWinner] = useState<number | null>(null);
  const [run, setRun] = useState(false);
  const [msg, setMsg] = useState('응원할 동물을 골라 주세요.');
  useTick(
    () => {
      if (winner === null) return;
      const next = pos.map((p, i) => Math.min(i === winner ? 100 : 96, p + (i === winner ? 1.6 : 1) + Math.random() * 3.2));
      setPos(next);
      if (next[winner] >= 100) {
        setRun(false);
        const win = winner === mine ? Math.floor(bet * RUNNERS[winner].pay) : 0;
        if (win) add(win);
        setMsg(`${RUNNERS[winner].n} 우승! (${signed(win - bet)})`);
        result('animal-race', '동물 경주', win - bet);
      }
    },
    run ? 90 : null
  );
  const go = () => {
    let r = Math.random();
    const w = RUNNERS.findIndex((x) => (r -= x.w) < 0);
    add(-bet);
    setPos([0, 0, 0, 0, 0]);
    setWinner(w < 0 ? 2 : w);
    setMsg('출발!');
    setRun(true);
    fx.ready();
  };
  return (
    <Shell title="동물 경주" hint="느린 동물일수록 배당이 커요." stats={[`내 콩 ${beans(chips)}`]}>
      <div className="space-y-2">
        {RUNNERS.map((x, i) => (
          <button
            key={x.n}
            type="button"
            disabled={run}
            aria-pressed={mine === i}
            onClick={() => setMine(i)}
            className={`block w-full rounded-xl border-2 p-2 text-left text-sm ${mine === i ? 'border-amber-400 bg-slate-800' : 'border-slate-700 bg-slate-950'}`}
          >
            <span className="flex justify-between">
              <span>{x.n}{mine === i && ' (내 선택)'}</span>
              <span className="text-slate-300">{x.pay}배 · 우승 확률 {Math.round(x.w * 100)}%</span>
            </span>
            <span className="relative mt-1 block h-8 border-r-4 border-dashed border-slate-400" aria-hidden="true">
              <span className="absolute text-2xl transition-[left] duration-100" style={{ left: `calc(${pos[i]}% - ${pos[i] * 0.3}px)`, transform: 'scaleX(-1)' }}>{x.e}</span>
            </span>
          </button>
        ))}
      </div>
      <Say>{msg}</Say>
      <BetPicker chips={chips} bet={bet} setBet={setBet} disabled={run} />
      <Btn kind="main" className="w-full" disabled={run || chips < bet} onClick={go}>출발</Btn>
      <Notice chips={chips} refill={refill} idle={!run} />
    </Shell>
  );
}
