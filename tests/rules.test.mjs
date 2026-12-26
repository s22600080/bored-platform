// 실행: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import * as R from '../src/lib/rules.ts';
import { fit } from '../src/lib/gameStore.ts';

const h = (s) => s.split(' ').map((t) => ({ m: parseInt(t, 10), a: t.endsWith('a') }));
const c = (s) => s.split(' ').map((t) => ({ s: 'SHDC'.indexOf(t[0]), n: { J: 11, Q: 12, K: 13, A: 14 }[t.slice(1)] ?? Number(t.slice(1)) }));
const wins = (...hands) => R.seotdaJudge(hands.map(h));

test('섯다 족보 이름', () => {
  for (const [a, b] of [['3a 8a', '38광땡'], ['1a 3a', '13광땡'], ['3b 8a', '1끗'], ['10a 10b', '장땡'], ['1b 2a', '알리'], ['4b 1a', '독사'], ['9a 1a', '구삥'], ['4b 6a', '세륙'], ['4a 7a', '암행어사'], ['4b 7a', '1끗'], ['3a 7a', '땡잡이'], ['3b 7a', '망통'], ['2a 7a', '갑오'], ['4a 9a', '멍텅구리 구사'], ['4b 9a', '구사']])
    assert.equal(R.seotdaRank(h(a)).name, b, a);
});
test('섯다 승부와 특수 족보', () => {
  assert.deepEqual(wins('3a 8a', '4a 7a').winners, [0]); // 암행어사도 38광땡은 못 잡는다
  assert.deepEqual(wins('1a 8a', '4a 7a').winners, [1]);
  assert.deepEqual(wins('9a 9b', '3a 7a').winners, [1]);
  assert.deepEqual(wins('10a 10b', '3a 7a').winners, [0]);
  assert.deepEqual(wins('2a 6a', '4a 7a').winners, [0]);
  assert.equal(wins('1a 2a', '4b 9a').redraw, true);
  assert.equal(wins('5a 5b', '4b 9a').redraw, false);
  assert.equal(wins('5a 5b', '4a 9a').redraw, true);
  assert.equal(wins('1a 3a', '4a 9a').redraw, false);
  assert.deepEqual(wins('2a 6a', '3b 5b').winners, [0, 1]);
});
test('포커 족보', () => {
  const lv = (s) => R.pokerRank(c(s)).name;
  assert.equal(lv('SA SK SQ SJ S10'), '스트레이트 플러시');
  assert.equal(lv('SA H2 D3 C4 S5'), '스트레이트');
  assert.equal(lv('SK HK DK C4 S4'), '풀하우스');
  assert.equal(lv('SK HK DQ CQ S4'), '투페어');
  assert.equal(lv('SQ HK DA C2 S3'), '하이카드');
  assert.equal(R.compareKeys(R.pokerRank(c('SA H2 D3 C4 S5')).key, R.pokerRank(c('S2 H3 D4 C5 S6')).key), -1);
  assert.equal(R.compareKeys(R.pokerRank(c('SK HK D3 C4 S5')).key, R.pokerRank(c('DK CK H3 S4 H6')).key), -1);
  assert.deepEqual(R.pokerDiscard(c('SK HK D3 C4 S5')), [2, 3, 4]);
});
test('블랙잭과 바카라', () => {
  assert.deepEqual(R.blackjackTotal(c('SA HK')), { total: 21, soft: true });
  assert.deepEqual(R.blackjackTotal(c('SA HA D9')), { total: 21, soft: true });
  assert.deepEqual(R.blackjackTotal(c('SA HK D5')), { total: 16, soft: false });
  assert.equal(R.baccaratTotal(c('S9 H8')), 7);
  assert.equal(R.baccaratPlay(c('S9 HK D2 C3')).winner, 'player');
  assert.equal(R.baccaratPlay(c('S2 H3 D3 CK S8 H9')).banker.length, 2); // 뱅커 3, 셋째 장이 8이면 받지 않는다
  assert.equal(R.baccaratPlay(c('S2 H3 D3 CK S7 H9')).banker.length, 3);
});
test('베팅: 콩이 새거나 음수가 되지 않는다', () => {
  for (let k = 0; k < 3000; k += 1) {
    const chips = Math.floor(Math.random() * 60);
    const t = { pot: 30, chips, out: [false, false], toCall: 0, log: '' };
    const n = R.betRound(t, Math.random() < 0.5 ? 'half' : 'check', [Math.random(), Math.random()], ['a', 'b'], Math.random);
    assert.ok(n.chips >= 0 && n.toCall <= n.chips && n.pot >= 30);
    const m = n.toCall ? R.betRound(n, 'call', [], [], Math.random) : n;
    assert.equal(m.pot + m.chips >= 30 + chips, true);
    assert.ok(m.chips >= 0 && m.toCall === 0);
  }
});
test('오목·사목·틱택토 봇', () => {
  const b = Array(169).fill(0);
  [0, 1, 2, 3].forEach((i) => (b[13 * 5 + 4 + i] = 1));
  assert.ok([13 * 5 + 3, 13 * 5 + 8].includes(R.omokMove(b, 13, Math.random)));
  assert.equal(R.lineWin([1, 1, 1, 0, 0, 0, 0, 0, 0], 3, 3, 1, 3), true);
  const k = Array(42).fill(0);
  [35, 36, 37].forEach((i) => (k[i] = 1));
  assert.equal(R.connectMove(k, Math.random), 3);
  // 제대로 두면 절대 지지 않는다
  for (let g = 0; g < 60; g += 1) {
    const t = Array(9).fill(0);
    for (let turn = 1; t.includes(0); turn = 3 - turn) {
      const free = t.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      const at = turn === 1 ? free[Math.floor(Math.random() * free.length)] : R.ticMove(t, Math.random, 0);
      t[at] = turn;
      if (R.lineWin(t, 3, 3, at, 3)) {
        assert.equal(turn, 2);
        break;
      }
    }
  }
});
test('오델로', () => {
  const b = Array(64).fill(0);
  b[27] = b[36] = 2;
  b[28] = b[35] = 1;
  assert.deepEqual(R.moves(b, 1).sort((x, y) => x - y), [19, 26, 37, 44]);
  assert.equal(R.othelloPut(b, 19, 1).filter((v) => v === 1).length, 4);
});
test('숫자야구, 31, 야추', () => {
  assert.deepEqual(R.strikeBall('123', '132'), [1, 2]);
  for (let last = 0; last < 30; last += 1) {
    const n = R.baskinCount(last, Math.random);
    assert.ok(n >= 1 && n <= 3 && last + n <= 31);
  }
  assert.equal(27 + R.baskinCount(27, Math.random), 30);
  assert.equal(R.yachtScore([3, 3, 3, 5, 5], 8), 19);
  assert.equal(R.yachtScore([1, 2, 3, 4, 6], 9), 15);
  assert.equal(R.yachtScore([2, 3, 4, 5, 6], 10), 30);
  assert.equal(R.yachtScore([4, 4, 4, 4, 1], 7), 17);
});
test('퍼즐', () => {
  assert.deepEqual(R.slide([2, 2, 2, 2]), { line: [4, 4, 0, 0], gain: 8 });
  assert.deepEqual(R.slide([0, 4, 0, 2]), { line: [4, 2, 0, 0], gain: 0 });
  const done = [...Array(15).keys()].map((i) => i + 1).concat(0);
  assert.equal(R.solvable15(done), true);
  [done[0], done[1]] = [done[1], done[0]];
  assert.equal(R.solvable15(done), false);
  assert.equal(R.sudokuSolve([1, 2, 3, 4, 5, 6, 4, 5, 6, 1, 2, 3, 2, 3, 1, 5, 6, 4, 5, 6, 4, 2, 3, 1, 3, 1, 2, 6, 4, 5, 6, 4, 5, 3, 1, 0]), 1);
});
test('깨진 저장값은 처음 값으로', () => {
  assert.deepEqual(fit({ n: 1, l: [] }, { n: 'x', l: 3, z: 1 }), { n: 1, l: [] });
  assert.deepEqual(fit({ n: 1 }, null), { n: 1 });
  assert.equal(fit(5, NaN), 5);
});

test('이긴 줄의 칸을 모두 찾는다', () => {
  const b = Array(169).fill(0);
  for (const i of [14, 28, 42, 56, 70]) b[i] = 1;
  assert.deepEqual(R.winCells(b, 13, 13, 42, 5).sort((x, y) => x - y), [14, 28, 42, 56, 70]);
  b[70] = 2;
  assert.deepEqual(R.winCells(b, 13, 13, 42, 5), []);
});

test('어려운 봇은 이길 수를 두고 질 수를 막는다', () => {
  const at = (x, y) => y * 13 + x;
  let b = Array(169).fill(0);
  for (const x of [3, 4, 6, 7]) b[at(x, 6)] = 2;
  b[at(5, 7)] = b[at(6, 8)] = b[at(7, 9)] = b[at(8, 10)] = 1;
  assert.equal(R.omokHard(b, 13, () => 0.9), at(5, 6)); // 막기보다 이기기
  b = Array(169).fill(0);
  for (const x of [3, 4, 6, 7]) b[at(x, 6)] = 1;
  b[at(0, 0)] = b[at(12, 12)] = b[at(0, 12)] = 2;
  assert.equal(R.omokHard(b, 13, () => 0.9), at(5, 6)); // 사이가 빈 넷도 막는다
  b = Array(42).fill(0);
  for (const y of [5, 4, 3]) { b[y * 7] = 1; b[y * 7 + 6] = 2; }
  assert.equal(R.connectHard(b, () => 0.1), 6);
  b[3 * 7 + 6] = 0;
  assert.equal(R.connectHard(b, () => 0.1), 0);
});
test('어려운 봇은 늘 둘 수 있는 칸에 둔다', () => {
  let g = Array(64).fill(0);
  g[27] = g[36] = 2; g[28] = g[35] = 1;
  let who = 1; let pass = 0; let k = 0;
  while (pass < 2) {
    const v = who === 2 ? g : g.map((x) => (x ? 3 - x : 0));
    const list = R.moves(v, 2);
    if (!list.length) { pass += 1; who = 3 - who; continue; }
    pass = 0;
    const m = who === 2 ? R.othelloHard(v, () => 0.5) : list[(k += 7) % list.length];
    assert.ok(list.includes(m));
    g = R.othelloPut(g, m, who); who = 3 - who;
  }
});

test('9×9 스도쿠를 채우고, 답이 여럿이면 여럿이라고 한다', () => {
  const b = Array(81).fill(0);
  assert.equal(R.sudokuSolve(b, 1, Math.random), 1);
  assert.ok(b.every((v, i) => v >= 1 && v <= 9 && R.sudokuOk(b, i, v)));
  assert.equal(R.sudokuSolve([...b], 2), 1);
  assert.equal(R.sudokuSolve(Array(81).fill(0), 2), 2);
  const bad = [...b]; bad[0] = 0; bad[1] = b[0];
  assert.equal(R.sudokuSolve(bad, 2), 0);
});
