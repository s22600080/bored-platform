import assert from 'node:assert/strict';
import test from 'node:test';
import { CONTENTS } from '../src/data/contents.ts';
import { currentRun, dailyChallenge, dayKey, dayNumber, longestRun } from '../src/lib/daily.ts';
import { findCode, mergeGames, pack, unpack } from '../src/lib/transfer.ts';

test('오늘의 도전은 날마다 다르고 한 바퀴 안에 되풀이되지 않는다', () => {
  assert.equal(dailyChallenge(CONTENTS, '2026-12-25').slug, dailyChallenge([...CONTENTS].reverse(), '2026-12-25').slug);
  const start = dayNumber('2026-12-25');
  const all = Array.from({ length: 1000 }, (_, i) => dailyChallenge(CONTENTS, dayKey(start + i)));
  const pool = new Set(all.map((c) => c.slug)).size;
  assert.ok(pool >= 60, `도전이 ${pool}개뿐`);
  const cut = pool - (start % pool);
  assert.equal(new Set(all.slice(cut, cut + pool).map((c) => c.slug)).size, pool);
  assert.ok(all.every((c) => c.category !== '봇 대결·카드'));
});
test('연속 기록', () => {
  const days = ['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-05'];
  assert.equal(currentRun(days, '2026-03-01'), 3);
  assert.equal(currentRun(days, '2026-03-02'), 3);
  assert.equal(currentRun(days, '2026-03-03'), 0);
  assert.equal(longestRun([...days, 'x', '2026-03-05']), 3);
  assert.equal(currentRun([], '2026-03-03'), 0);
});
test('옮기기 링크는 그대로 돌아온다', async () => {
  const text = JSON.stringify({ 말: '한글과 🎲', n: Array.from({ length: 5000 }, (_, i) => i) });
  const code = await pack(text);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.equal(await unpack(findCode(`보냄 https://bored-platform.vercel.app/move/#d=${code} 끝`)), text);
  assert.equal(findCode(code), code);
  assert.equal(findCode('안녕하세요'), '');
  await assert.rejects(unpack(code.slice(0, 50)));
  await assert.rejects(unpack(await pack('0'.repeat(3_000_000))));
});
test('합치면 어느 쪽 기록도 줄지 않는다', () => {
  const m = mergeGames(
    { 'best:snake': 10, 'best:mouse-maze': 9, streak: { days: ['2026-01-02'], best: 4 }, countries: ['한국'], sky: { a: 1 }, gacha: { got: { 곰: 2 }, day: 'x' } },
    { 'best:snake': 7, 'best:mouse-maze': 5, 'best:stroop': 3, streak: { days: ['2026-01-01'], best: 2 }, countries: ['일본', '한국'], sky: { a: 2 }, gacha: { got: { 곰: 1, 새: 1 }, day: 'y' } }
  );
  assert.equal(m['best:snake'], 10);
  assert.equal(m['best:mouse-maze'], 5);
  assert.equal(m['best:stroop'], 3);
  assert.deepEqual(m.streak, { days: ['2026-01-01', '2026-01-02'], best: 4 });
  assert.deepEqual(m.countries, ['한국', '일본']);
  assert.deepEqual(m.sky, { a: 1 });
  assert.deepEqual(m.gacha.got, { 곰: 2, 새: 1 });
});
