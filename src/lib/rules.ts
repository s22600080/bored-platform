/** 카드·보드게임 규칙. 화면과 떼어 두어 tests/rules.test.mjs로 시험한다. */

/* ----------------------------- 섯다 ----------------------------- */
/** 화투 한 장. a = 1·3·8월은 광, 나머지는 열끗. b = 8월은 열끗, 나머지는 띠 */
export interface Hwatu {
  m: number;
  a: boolean;
}
export const HWATU: Hwatu[] = Array.from({ length: 20 }, (_, i) => ({ m: Math.floor(i / 2) + 1, a: i % 2 === 0 }));
export const isGwang = (c: Hwatu) => c.a && (c.m === 1 || c.m === 3 || c.m === 8);

export interface SeotdaRank {
  score: number;
  name: string;
  special?: 'amhaeng' | 'ttaeng' | 'gusa' | 'mungu';
}
export function seotdaRank(hand: Hwatu[]): SeotdaRank {
  const [x, y] = [...hand].sort((p, q) => p.m - q.m);
  const is = (p: number, q: number) => x.m === p && y.m === q;
  if (isGwang(x) && isGwang(y)) {
    if (is(3, 8)) return { score: 1000, name: '38광땡' };
    return { score: 900, name: `${x.m}${y.m}광땡` };
  }
  if (x.m === y.m) return { score: 800 + x.m, name: x.m === 10 ? '장땡' : `${x.m}땡` };
  if (is(4, 7) && x.a && y.a) return { score: 1, name: '암행어사', special: 'amhaeng' };
  if (is(3, 7) && x.a && y.a) return { score: 0, name: '땡잡이', special: 'ttaeng' };
  if (is(4, 9)) return x.a && y.a ? { score: 3, name: '멍텅구리 구사', special: 'mungu' } : { score: 3, name: '구사', special: 'gusa' };
  if (is(1, 2)) return { score: 700, name: '알리' };
  if (is(1, 4)) return { score: 690, name: '독사' };
  if (is(1, 9)) return { score: 680, name: '구삥' };
  if (is(1, 10)) return { score: 670, name: '장삥' };
  if (is(4, 10)) return { score: 660, name: '장사' };
  if (is(4, 6)) return { score: 650, name: '세륙' };
  const k = (x.m + y.m) % 10;
  return { score: k, name: k === 9 ? '갑오' : k === 0 ? '망통' : `${k}끗` };
}
/** 남은 사람들의 패를 겨룬다. redraw면 재경기 */
export function seotdaJudge(hands: Hwatu[][]): { winners: number[]; redraw: boolean } {
  const ranks = hands.map(seotdaRank);
  const best = Math.max(...ranks.map((r) => r.score));
  const who = (s: SeotdaRank['special']) => ranks.map((r, i) => (r.special === s ? i : -1)).filter((i) => i >= 0);
  if (best === 900 && who('amhaeng').length) return { winners: who('amhaeng'), redraw: false };
  if (best >= 801 && best <= 809 && who('ttaeng').length) return { winners: who('ttaeng'), redraw: false };
  if (best <= 810 && who('mungu').length) return { winners: [], redraw: true };
  if (best <= 700 && who('gusa').length) return { winners: [], redraw: true };
  return { winners: ranks.map((r, i) => (r.score === best ? i : -1)).filter((i) => i >= 0), redraw: false };
}

/* ----------------------------- 트럼프 ----------------------------- */
export interface Card {
  n: number; // 2..14 (11 J, 12 Q, 13 K, 14 A)
  s: number; // 0 ♠ 1 ♥ 2 ♦ 3 ♣
}
export const DECK: Card[] = Array.from({ length: 52 }, (_, i) => ({ n: (i % 13) + 2, s: Math.floor(i / 13) }));
export const cardName = (c: Card) => `${'♠♥♦♣'[c.s]}${({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' } as Record<number, string>)[c.n] ?? c.n}`;

const POKER = ['하이카드', '원페어', '투페어', '트리플', '스트레이트', '플러시', '풀하우스', '포카드', '스트레이트 플러시'];
export function pokerRank(hand: Card[]): { key: number[]; name: string } {
  const count = new Map<number, number>();
  hand.forEach((c) => count.set(c.n, (count.get(c.n) ?? 0) + 1));
  const groups = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  let order = groups.map((x) => x[0]);
  const flush = hand.every((c) => c.s === hand[0].s);
  const ns = [...new Set(hand.map((c) => c.n))].sort((a, b) => b - a);
  let straight = ns.length === 5 && ns[0] - ns[4] === 4;
  if (ns.join() === '14,5,4,3,2') {
    straight = true;
    order = [5, 4, 3, 2, 1];
  }
  const shape = groups.map((x) => x[1]).join('');
  const lv = straight && flush ? 8 : shape === '41' ? 7 : shape === '32' ? 6 : flush ? 5 : straight ? 4 : shape === '311' ? 3 : shape === '221' ? 2 : shape === '2111' ? 1 : 0;
  return { key: [lv, ...order], name: POKER[lv] };
}
export function compareKeys(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}
/** 봇이 바꿀 카드: 짝·스트레이트·네 장짜리 같은 무늬는 지키고 나머지를 바꾼다 */
export function pokerDiscard(hand: Card[]): number[] {
  const r = pokerRank(hand);
  if (r.key[0] >= 4) return [];
  for (let s = 0; s < 4; s += 1) if (hand.filter((c) => c.s === s).length === 4) return hand.map((c, i) => (c.s === s ? -1 : i)).filter((i) => i >= 0);
  const count = (n: number) => hand.filter((c) => c.n === n).length;
  if (r.key[0] >= 1) return hand.map((c, i) => (count(c.n) > 1 ? -1 : i)).filter((i) => i >= 0);
  const keep = [...hand].sort((a, b) => b.n - a.n).slice(0, 2);
  return hand.map((c, i) => (keep.includes(c) ? -1 : i)).filter((i) => i >= 0);
}

export function blackjackTotal(hand: Card[]): { total: number; soft: boolean } {
  let total = hand.reduce((s, c) => s + (c.n === 14 ? 11 : Math.min(c.n, 10)), 0);
  let aces = hand.filter((c) => c.n === 14).length;
  while (total > 21 && aces) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 };
}

const bacValue = (c: Card) => (c.n === 14 ? 1 : c.n >= 10 ? 0 : c.n);
export const baccaratTotal = (h: Card[]) => h.reduce((s, c) => s + bacValue(c), 0) % 10;
/** 덱 앞에서부터 나눠 한 판을 끝까지 진행한다 */
export function baccaratPlay(deck: Card[]): { player: Card[]; banker: Card[]; winner: 'player' | 'banker' | 'tie' } {
  const d = [...deck];
  const take = () => d.shift() as Card;
  const player = [take(), take()];
  const banker = [take(), take()];
  const p = baccaratTotal(player);
  const b = baccaratTotal(banker);
  if (p < 8 && b < 8) {
    let third: number | null = null;
    if (p <= 5) {
      const c = take();
      third = bacValue(c);
      player.push(c);
    }
    const draw =
      third === null
        ? b <= 5
        : b <= 2 || (b === 3 && third !== 8) || (b === 4 && third >= 2 && third <= 7) || (b === 5 && third >= 4 && third <= 7) || (b === 6 && (third === 6 || third === 7));
    if (draw) banker.push(take());
  }
  const x = baccaratTotal(player);
  const y = baccaratTotal(banker);
  return { player, banker, winner: x > y ? 'player' : x < y ? 'banker' : 'tie' };
}

/* ------------------------- 봇과 하는 한 번 올리기 베팅 ------------------------- */
export interface Table {
  pot: number;
  chips: number;
  out: boolean[]; // 봇이 접었는가
  toCall: number; // 내가 더 내야 하는 콩
  log: string;
}
/**
 * check = 그대로, half = 판돈 절반 올리기, call = 봇이 올린 만큼 내기.
 * strength는 봇마다 0(약함)~1(강함). 봇은 내 콩보다 많이 올리지 않는다.
 */
export function betRound(t: Table, act: 'check' | 'half' | 'call', strength: number[], names: string[], random: () => number): Table {
  if (act === 'call') {
    const pay = Math.min(t.toCall, t.chips);
    return { ...t, pot: t.pot + pay, chips: t.chips - pay, toCall: 0, log: `${pay}콩을 내고 따라갔어요.` };
  }
  const out = [...t.out];
  let { pot, chips } = t;
  const log: string[] = [];
  const amount = Math.min(Math.max(1, Math.floor(pot / 2)), chips);
  if (act === 'half' && amount > 0) {
    chips -= amount;
    pot += amount;
    log.push(`내가 ${amount}콩을 올렸어요.`);
    strength.forEach((s, i) => {
      if (out[i]) return;
      if (s + random() * 0.45 < 0.42) {
        out[i] = true;
        log.push(`${names[i]} 다이.`);
      } else {
        pot += amount;
        log.push(`${names[i]} 콜.`);
      }
    });
    return { pot, chips, out, toCall: 0, log: log.join(' ') };
  }
  const raiser = strength.findIndex((s, i) => !out[i] && s + random() * 0.5 > 0.95);
  if (raiser >= 0 && amount > 0) {
    pot += amount;
    log.push(`${names[raiser]}이(가) ${amount}콩을 올렸어요!`);
    strength.forEach((s, i) => {
      if (out[i] || i === raiser) return;
      if (s + random() * 0.45 < 0.42) {
        out[i] = true;
        log.push(`${names[i]} 다이.`);
      } else {
        pot += amount;
        log.push(`${names[i]} 콜.`);
      }
    });
    return { pot, chips, out, toCall: amount, log: log.join(' ') };
  }
  return { ...t, toCall: 0, log: '모두 그대로 갔어요.' };
}

/* ----------------------------- 판 게임 ----------------------------- */
/** 0 빈칸, 1 나, 2 봇 */
export type Grid = number[];
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

/** 마지막에 둔 자리로 n개 이상 이어졌는지 */
export function lineWin(b: Grid, w: number, h: number, at: number, n: number): boolean {
  const who = b[at];
  if (!who) return false;
  const x0 = at % w;
  const y0 = Math.floor(at / w);
  return DIRS.some(([dx, dy]) => {
    let c = 1;
    for (const s of [1, -1])
      for (let i = 1; ; i += 1) {
        const x = x0 + dx * i * s;
        const y = y0 + dy * i * s;
        if (x < 0 || y < 0 || x >= w || y >= h || b[y * w + x] !== who) break;
        c += 1;
      }
    return c >= n;
  });
}
/** 이긴 줄에 들어간 칸들. 이긴 줄이 아니면 빈 목록 */
export function winCells(b: Grid, w: number, h: number, at: number, n: number): number[] {
  const who = b[at];
  if (!who) return [];
  const cells = new Set<number>();
  for (const [dx, dy] of DIRS) {
    const line = [at];
    for (const s of [1, -1])
      for (let i = 1; ; i += 1) {
        const x = (at % w) + dx * i * s;
        const y = Math.floor(at / w) + dy * i * s;
        if (x < 0 || y < 0 || x >= w || y >= h || b[y * w + x] !== who) break;
        line.push(y * w + x);
      }
    if (line.length >= n) line.forEach((c) => cells.add(c));
  }
  return [...cells];
}
/** 오목 봇: 빈칸마다 내 줄과 상대 줄을 함께 점수로 매긴다 */
export function omokMove(b: Grid, size: number, random: () => number): number {
  if (b.every((v) => v === 0)) return Math.floor((size * size) / 2);
  let best = -1;
  let top = -1;
  const value = [0, 1, 12, 130, 2500, 100000];
  for (let at = 0; at < b.length; at += 1) {
    if (b[at]) continue;
    const x0 = at % size;
    const y0 = Math.floor(at / size);
    let score = 0;
    for (const who of [2, 1])
      for (const [dx, dy] of DIRS) {
        let run = 1;
        let open = 0;
        for (const s of [1, -1]) {
          let i = 1;
          for (; ; i += 1) {
            const x = x0 + dx * i * s;
            const y = y0 + dy * i * s;
            if (x < 0 || y < 0 || x >= size || y >= size) break;
            const v = b[y * size + x];
            if (v === who) run += 1;
            else {
              if (v === 0) open += 1;
              break;
            }
          }
        }
        if (run >= 5 || open) score += value[Math.min(run, 5)] * (run >= 5 ? 1 : open) * (who === 2 ? 1.1 : 1);
      }
    score += random() * 0.9 - (Math.abs(x0 - size / 2) + Math.abs(y0 - size / 2)) * 0.02;
    if (score > top) {
      top = score;
      best = at;
    }
  }
  return best;
}

/** 사목: 7×6. 떨어질 칸, 못 두면 -1 */
export function dropAt(b: Grid, col: number): number {
  for (let y = 5; y >= 0; y -= 1) if (!b[y * 7 + col]) return y * 7 + col;
  return -1;
}
export function connectMove(b: Grid, random: () => number): number {
  const search = (g: Grid, who: number, depth: number, lo: number, hi: number): number => {
    if (depth === 0) return 0;
    let best = -Infinity;
    for (const c of [3, 2, 4, 1, 5, 0, 6]) {
      const at = dropAt(g, c);
      if (at < 0) continue;
      g[at] = who;
      const v = lineWin(g, 7, 6, at, 4) ? 100 + depth : -search(g, 3 - who, depth - 1, -hi, -lo);
      g[at] = 0;
      best = Math.max(best, v);
      lo = Math.max(lo, v);
      if (lo >= hi) break;
    }
    return best === -Infinity ? 0 : best;
  };
  let col = -1;
  let top = -Infinity;
  const g = [...b];
  for (let c = 0; c < 7; c += 1) {
    const at = dropAt(g, c);
    if (at < 0) continue;
    g[at] = 2;
    const v = (lineWin(g, 7, 6, at, 4) ? 1000 : -search(g, 1, 5, -Infinity, Infinity)) + random() * 0.5 - Math.abs(3 - c) * 0.2;
    g[at] = 0;
    if (v > top) {
      top = v;
      col = c;
    }
  }
  return col;
}

/** 오델로: 두면 뒤집히는 칸들 */
export function flips(b: Grid, at: number, who: number): number[] {
  if (b[at]) return [];
  const out: number[] = [];
  const x0 = at % 8;
  const y0 = Math.floor(at / 8);
  for (let dx = -1; dx <= 1; dx += 1)
    for (let dy = -1; dy <= 1; dy += 1) {
      if (!dx && !dy) continue;
      const run: number[] = [];
      for (let i = 1; ; i += 1) {
        const x = x0 + dx * i;
        const y = y0 + dy * i;
        if (x < 0 || y < 0 || x > 7 || y > 7) break;
        const v = b[y * 8 + x];
        if (v === 3 - who) run.push(y * 8 + x);
        else {
          if (v === who) out.push(...run);
          break;
        }
      }
    }
  return out;
}
export const moves = (b: Grid, who: number) => b.map((_, i) => i).filter((i) => flips(b, i, who).length > 0);
export function othelloPut(b: Grid, at: number, who: number): Grid {
  const n = [...b];
  [at, ...flips(b, at, who)].forEach((i) => {
    n[i] = who;
  });
  return n;
}
const WEIGHT = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5];
const weight = (i: number) => WEIGHT[i < 32 ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8)];
export function othelloMove(b: Grid, random: () => number): number {
  let best = -1;
  let top = -Infinity;
  for (const at of moves(b, 2)) {
    const n = othelloPut(b, at, 2);
    const reply = Math.max(0, ...moves(n, 1).map((m) => weight(m) + flips(n, m, 1).length));
    const v = weight(at) + flips(b, at, 2).length - reply + random();
    if (v > top) {
      top = v;
      best = at;
    }
  }
  return best;
}
/* ------------------------- 어려운 봇 ------------------------- */
/** 오목에서 돌 하나를 놓았을 때 다섯 칸 묶음마다의 값. 한쪽 돌만 있는 묶음만 센다 */
const FIVE = [0, 1, 8, 60, 700, 100000];
const WINDOWS = new Map<number, { cells: number[][]; at: number[][] }>();
function windows(size: number) {
  const kept = WINDOWS.get(size);
  if (kept) return kept;
  const cells: number[][] = [];
  const at: number[][] = Array.from({ length: size * size }, () => []);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1)
      for (const [dx, dy] of DIRS) {
        const ex = x + dx * 4;
        const ey = y + dy * 4;
        if (ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
        const w = [0, 1, 2, 3, 4].map((i) => (y + dy * i) * size + x + dx * i);
        w.forEach((c) => at[c].push(cells.length));
        cells.push(w);
      }
  const made = { cells, at };
  WINDOWS.set(size, made);
  return made;
}
/** 오목 어려움: 네 개 잇기를 이어 가는 이기는 길을 먼저 찾고, 없으면 네 수 앞까지 본다 */
export function omokHard(board: Grid, size: number, random: () => number): number {
  const g = [...board];
  if (g.every((v) => !v)) return Math.floor((size * size) / 2);
  const { cells, at } = windows(size);
  const mine = cells.map((w) => w.filter((c) => g[c] === 2).length);
  const yours = cells.map((w) => w.filter((c) => g[c] === 1).length);
  let sum = 0;
  const worth = (i: number) => (yours[i] ? (mine[i] ? 0 : -FIVE[yours[i]] * 1.05) : FIVE[mine[i]]);
  cells.forEach((_, i) => { sum += worth(i); });
  const put = (c: number, who: number, add: number) => {
    const count = who === 2 ? mine : yours;
    for (const i of at[c]) { sum -= worth(i); count[i] += add; sum += worth(i); }
    g[c] = add > 0 ? who : 0;
  };
  /** 한 수로 다섯이 되는 칸들 */
  const fives = (who: number): number[] => {
    const own = who === 2 ? mine : yours;
    const other = who === 2 ? yours : mine;
    const out = new Set<number>();
    for (let i = 0; i < cells.length; i += 1) if (own[i] === 4 && !other[i]) out.add(cells[i].find((c) => !g[c])!);
    return [...out];
  };
  const gain = (c: number, who: number) => {
    const own = who === 2 ? mine : yours;
    const other = who === 2 ? yours : mine;
    let v = 0;
    for (const i of at[c]) {
      if (!other[i]) v += FIVE[own[i] + 1] - FIVE[own[i]];
      if (!own[i]) v += (FIVE[other[i] + 1] - FIVE[other[i]]) * 0.9;
    }
    return v;
  };
  const near = (): number[] => {
    const out: number[] = [];
    for (let c = 0; c < g.length; c += 1) {
      if (g[c]) continue;
      const x = c % size;
      const y = Math.floor(c / size);
      let ok = false;
      for (let dy = -2; dy <= 2 && !ok; dy += 1)
        for (let dx = -2; dx <= 2 && !ok; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < size && ny < size && g[ny * size + nx]) ok = true;
        }
      if (ok) out.push(c);
    }
    return out;
  };
  const best = (who: number, n: number) => near().map((c) => [gain(c, who), c]).sort((p, q) => q[0] - p[0]).slice(0, n).map((p) => p[1]);
  let budget = 6000;
  /** 네 개를 잇달아 만들어 이기는 첫 수. 없으면 -1 */
  const chain = (who: number, depth: number): number => {
    const win = fives(who);
    if (win.length) return win[0];
    if (!depth || (budget -= 1) < 0) return -1;
    const must = fives(3 - who);
    if (must.length > 1) return -1;
    const own = who === 2 ? mine : yours;
    const other = who === 2 ? yours : mine;
    const tries = must.length ? must : [...new Set(cells.flatMap((w, i) => (own[i] === 3 && !other[i] ? w.filter((c) => !g[c]) : [])))];
    for (const c of tries) {
      put(c, who, 1);
      const next = fives(who);
      let won = next.length > 1;
      if (next.length === 1) {
        put(next[0], 3 - who, 1);
        won = chain(who, depth - 1) >= 0;
        put(next[0], 3 - who, -1);
      }
      put(c, who, -1);
      if (won) return c;
    }
    return -1;
  };
  const search = (who: number, depth: number, lo: number, hi: number): number => {
    if (fives(who).length) return 90000 + depth;
    const must = fives(3 - who);
    if (must.length > 1) return -80000 - depth;
    if (!depth) return who === 2 ? sum : -sum;
    let top = -Infinity;
    for (const c of must.length ? must : best(who, 8)) {
      put(c, who, 1);
      const v = -search(3 - who, depth - 1, -hi, -lo);
      put(c, who, -1);
      if (v > top) top = v;
      if (v > lo) lo = v;
      if (lo >= hi) break;
    }
    return top === -Infinity ? 0 : top;
  };
  const win = chain(2, 8);
  if (win >= 0) return win;
  const must = fives(1);
  if (must.length) return must[0];
  // 값이 같으면 먼저 본 것을 고르므로, 순서를 조금 흔들어 늘 같은 판이 되지 않게 한다
  let list = best(2, 14);
  if (g.filter(Boolean).length < 6 && random() < 0.5) [list[0], list[1]] = [list[1] ?? list[0], list[0]];
  // 상대가 잇달아 이기는 길이 있으면, 그 길을 끊는 수만 남긴다
  budget = 4000;
  if (chain(1, 6) >= 0) {
    const safe = list.filter((c) => {
      budget = 1500;
      put(c, 2, 1);
      const lost = chain(1, 6) >= 0;
      put(c, 2, -1);
      return !lost;
    });
    if (safe.length) list = safe;
  }
  let pickAt = list[0];
  let top = -Infinity;
  for (const c of list) {
    put(c, 2, 1);
    const v = -search(1, 5, -Infinity, -top);
    put(c, 2, -1);
    if (v > top) { top = v; pickAt = c; }
  }
  return pickAt;
}
/** 사목 어려움: 여덟 수 앞까지 보고, 끝에서는 네 칸 묶음의 값을 센다 */
export function connectHard(board: Grid, random: () => number): number {
  const g = [...board];
  const lines: number[][] = [];
  for (let y = 0; y < 6; y += 1)
    for (let x = 0; x < 7; x += 1)
      for (const [dx, dy] of DIRS) {
        const ex = x + dx * 3;
        const ey = y + dy * 3;
        if (ex >= 0 && ey >= 0 && ex < 7 && ey < 6) lines.push([0, 1, 2, 3].map((i) => (y + dy * i) * 7 + x + dx * i));
      }
  const value = () => {
    let v = 0;
    for (const l of lines) {
      let a = 0;
      let b = 0;
      for (const c of l) { if (g[c] === 2) a += 1; else if (g[c] === 1) b += 1; }
      if (a && !b) v += [0, 1, 4, 16][a] ?? 0;
      if (b && !a) v -= [0, 1, 4, 16][b] ?? 0;
    }
    return v;
  };
  const search = (who: number, depth: number, lo: number, hi: number): number => {
    if (!depth) return who === 2 ? value() : -value();
    let top = -Infinity;
    for (const c of [3, 2, 4, 1, 5, 0, 6]) {
      const at = dropAt(g, c);
      if (at < 0) continue;
      g[at] = who;
      const v = lineWin(g, 7, 6, at, 4) ? 10000 + depth : -search(3 - who, depth - 1, -hi, -lo);
      g[at] = 0;
      top = Math.max(top, v);
      lo = Math.max(lo, v);
      if (lo >= hi) break;
    }
    return top === -Infinity ? 0 : top;
  };
  let col = -1;
  let top = -Infinity;
  // 값이 같으면 먼저 본 줄을 고른다. 좌우 순서를 바꿔 늘 같은 판이 되지 않게 한다
  for (const c of random() < 0.5 ? [3, 2, 4, 1, 5, 0, 6] : [3, 4, 2, 5, 1, 6, 0]) {
    const at = dropAt(g, c);
    if (at < 0) continue;
    g[at] = 2;
    const v = lineWin(g, 7, 6, at, 4) ? 20000 : -search(1, 7, -Infinity, -top);
    g[at] = 0;
    if (v > top) { top = v; col = c; }
  }
  return col;
}
/** 오델로 어려움: 다섯 수 앞까지 보고, 열 칸이 남으면 끝까지 센다 */
export function othelloHard(board: Grid, random: () => number): number {
  const left = board.filter((v) => !v).length;
  const deep = left <= 10 ? 10 : 4;
  const count = (g: Grid) => g.reduce((n, v) => n + (v === 2 ? 1 : v === 1 ? -1 : 0), 0);
  const value = (g: Grid) => {
    let v = 0;
    for (let i = 0; i < 64; i += 1) if (g[i]) v += (g[i] === 2 ? 1 : -1) * weight(i);
    return v + (moves(g, 2).length - moves(g, 1).length) * 9;
  };
  const search = (g: Grid, who: number, depth: number, lo: number, hi: number, passed: boolean): number => {
    if (!depth) return who === 2 ? value(g) : -value(g);
    const list = moves(g, who);
    if (!list.length) {
      if (passed) return (who === 2 ? count(g) : -count(g)) * 1000;
      return -search(g, 3 - who, depth, -hi, -lo, true);
    }
    list.sort((p, q) => weight(q) - weight(p));
    let top = -Infinity;
    for (const at of list) {
      const v = -search(othelloPut(g, at, who), 3 - who, depth - 1, -hi, -lo, false);
      top = Math.max(top, v);
      lo = Math.max(lo, v);
      if (lo >= hi) break;
    }
    return top;
  };
  let best = -1;
  let top = -Infinity;
  const order = new Map(moves(board, 2).map((m) => [m, weight(m) + random()]));
  for (const at of [...order.keys()].sort((p, q) => order.get(q)! - order.get(p)!)) {
    const v = -search(othelloPut(board, at, 2), 1, deep, -Infinity, -top, false);
    if (v > top) { top = v; best = at; }
  }
  return best;
}
/** 틱택토: 지지 않는 수. ease 확률로 일부러 아무 데나 둔다 */
export function ticMove(b: Grid, random: () => number, ease = 0.25): number {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (random() < ease) return free[Math.floor(random() * free.length)];
  const go = (g: Grid, who: number): number => {
    let best = -2;
    let any = false;
    for (let i = 0; i < 9; i += 1) {
      if (g[i]) continue;
      any = true;
      g[i] = who;
      const v = lineWin(g, 3, 3, i, 3) ? 1 : -go(g, 3 - who);
      g[i] = 0;
      best = Math.max(best, v);
    }
    return any ? best : 0;
  };
  let best = free[0];
  let top = -2;
  const g = [...b];
  for (const i of free) {
    g[i] = 2;
    const v = lineWin(g, 3, 3, i, 3) ? 1 : -go(g, 1);
    g[i] = 0;
    if (v > top) {
      top = v;
      best = i;
    }
  }
  return best;
}

/** 숫자야구 */
export function strikeBall(secret: string, guess: string): [number, number] {
  let s = 0;
  let b = 0;
  [...guess].forEach((c, i) => {
    if (secret[i] === c) s += 1;
    else if (secret.includes(c)) b += 1;
  });
  return [s, b];
}
/** 배스킨라빈스 31: 봇이 부를 개수. 30을 자기가 부르려고 한다 */
export const baskinCount = (last: number, random: () => number) => (30 - last) % 4 || Math.min(31 - last, 1 + Math.floor(random() * 3));

/** 야추 점수표 */
export const YACHT = ['1', '2', '3', '4', '5', '6', '초이스', '포카드', '풀하우스', '스몰 스트레이트', '라지 스트레이트', '야추'];
export function yachtScore(d: number[], k: number): number {
  const sum = d.reduce((a, b) => a + b, 0);
  const c = [1, 2, 3, 4, 5, 6].map((n) => d.filter((x) => x === n).length);
  const run = (n: number) => c.map((v) => (v ? 1 : 0)).join('').includes('1'.repeat(n));
  if (k < 6) return c[k] * (k + 1);
  if (k === 6) return sum;
  if (k === 7) return Math.max(...c) >= 4 ? sum : 0;
  if (k === 8) return (c.includes(3) && c.includes(2)) || c.includes(5) ? sum : 0;
  if (k === 9) return run(4) ? 15 : 0;
  if (k === 10) return run(5) ? 30 : 0;
  return c.includes(5) ? 50 : 0;
}

/* ----------------------------- 퍼즐 ----------------------------- */
/** 2048 한 줄을 왼쪽으로 민다 */
export function slide(line: number[]): { line: number[]; gain: number } {
  const a = line.filter(Boolean);
  const out: number[] = [];
  let gain = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] === a[i + 1]) {
      out.push(a[i] * 2);
      gain += a[i] * 2;
      i += 1;
    } else out.push(a[i]);
  }
  while (out.length < line.length) out.push(0);
  return { line: out, gain };
}
/** 15퍼즐이 풀 수 있는 배치인지 (4×4, 0이 빈칸) */
export function solvable15(t: number[]): boolean {
  const a = t.filter(Boolean);
  let inv = 0;
  for (let i = 0; i < a.length; i += 1) for (let j = i + 1; j < a.length; j += 1) if (a[i] > a[j]) inv += 1;
  const rowFromBottom = 4 - Math.floor(t.indexOf(0) / 4);
  return (inv + rowFromBottom) % 2 === 1;
}
/** 스도쿠(6×6은 2×3 칸, 9×9는 3×3 칸)의 해답 개수. limit개를 찾으면 멈춘다. random을 주면 첫 해답을 b에 남긴다 */
export function sudokuSolve(b: number[], limit = 2, random?: () => number): number {
  const size = Math.sqrt(b.length);
  const tall = size / 3;
  const row = Array(size).fill(0) as number[];
  const col = Array(size).fill(0) as number[];
  const box = Array(size).fill(0) as number[];
  const boxOf = (i: number) => Math.floor(Math.floor(i / size) / tall) * (size / 3) + Math.floor((i % size) / 3);
  const flip = (i: number, bit: number) => { row[Math.floor(i / size)] ^= bit; col[i % size] ^= bit; box[boxOf(i)] ^= bit; };
  for (let i = 0; i < b.length; i += 1) {
    const bit = 1 << b[i];
    if (!b[i]) continue;
    if ((row[Math.floor(i / size)] | col[i % size] | box[boxOf(i)]) & bit) return 0;
    flip(i, bit);
  }
  let found = 0;
  const go = (): boolean => {
    // 넣을 수 있는 숫자가 가장 적은 칸부터 채운다
    let at = -1;
    let few = 99;
    let free: number[] = [];
    for (let i = 0; i < b.length && few > 1; i += 1) {
      if (b[i]) continue;
      const used = row[Math.floor(i / size)] | col[i % size] | box[boxOf(i)];
      const can: number[] = [];
      for (let v = 1; v <= size; v += 1) if (!(used & (1 << v))) can.push(v);
      if (can.length < few) { few = can.length; at = i; free = can; }
    }
    if (at < 0) { found += 1; return found >= limit; }
    if (random) free = free.map((v) => [random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    for (const v of free) {
      b[at] = v;
      flip(at, 1 << v);
      if (go()) { if (!random) b[at] = 0; return true; }
      flip(at, 1 << v);
      b[at] = 0;
    }
    return false;
  };
  go();
  return found;
}
export function sudokuOk(b: number[], at: number, v: number): boolean {
  const size = Math.sqrt(b.length);
  const tall = size / 3;
  const x = at % size;
  const y = Math.floor(at / size);
  return !b.some((c, i) => {
    if (i === at || c !== v) return false;
    const cx = i % size;
    const cy = Math.floor(i / size);
    return cx === x || cy === y || (Math.floor(cx / 3) === Math.floor(x / 3) && Math.floor(cy / tall) === Math.floor(y / tall));
  });
}
