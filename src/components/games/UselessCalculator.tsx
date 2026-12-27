'use client';

import React, { useEffect, useState } from 'react';
import { burstFrom, fx, vibrate } from '@/lib/feedback';
import {
  ASSUMPTIONS,
  MIN_YEAR,
  blinksSince,
  computeStats,
  daysLived,
  formatCount,
  formatDuration,
  parseBirthDate,
  type UselessStats,
} from '@/lib/uselessStats';

export default function UselessCalculator() {
  const [birth, setBirth] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UselessStats | null>(null);
  // 이 화면을 연 뒤 지난 초. 눈 깜빡임 어림값을 실시간으로 보여 주는 데만 쓴다.
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseBirthDate(birth);
    if (!parsed.ok) {
      fx.fail();
      setStats(null);
      setError(parsed.message);
      return;
    }
    const days = daysLived(parsed, new Date());
    if (days === null) {
      fx.fail();
      setStats(null);
      setError('아직 태어나지 않았어요. 오늘 또는 이전 날짜를 골라 주세요.');
      return;
    }
    setError(null);
    setStats(computeStats(days));
    fx.success();
    vibrate(12);
    const button = event.currentTarget.querySelector('button[type="submit"]');
    if (button) burstFrom(button, 18);
  };

  const rows = stats
    ? [
        {
          label: '눈을 깜빡인 횟수',
          value: `${formatCount(stats.blinks)} 번`,
          note: `분당 ${ASSUMPTIONS.blinksPerMinute}회 × 깨어 있는 ${ASSUMPTIONS.awakeHours}시간`,
        },
        {
          label: '눈을 감고 있던 시간',
          value: formatDuration(stats.blinkClosedSeconds),
          note: `깜빡일 때마다 ${ASSUMPTIONS.blinkSeconds}초`,
        },
        {
          label: '심장이 뛴 횟수',
          value: `${formatCount(stats.heartbeats)} 번`,
          note: `분당 ${ASSUMPTIONS.beatsPerMinute}회`,
        },
        {
          label: '숨을 쉰 횟수',
          value: `${formatCount(stats.breaths)} 번`,
          note: `분당 ${ASSUMPTIONS.breathsPerMinute}회`,
        },
        {
          label: '잠을 잔 시간',
          value: `${formatCount(stats.sleepHours)} 시간`,
          note: `하루 ${ASSUMPTIONS.sleepHours}시간`,
        },
      ]
    : [];

  return (
    <section className="mx-auto max-w-2xl space-y-6 pop rounded-3xl bg-slate-900 p-4 sm:p-6 text-slate-100">
      <header>
        <h2 className="font-display text-xl text-ink">쓸데없는 숫자 계산기</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#514759]">
          생일을 넣으면 살면서 눈을 몇 번 깜빡였는지 같은 쓸데없는 숫자를 어림해 드려요.
          생일은 저장하지 않고 이 화면에서만 계산해요.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <label htmlFor="birth-date" className="block text-sm font-semibold text-slate-100">
          내 생일
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <input
            id="birth-date"
            type="date"
            min={`${MIN_YEAR}-01-01`}
            value={birth}
            onChange={(e) => setBirth(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'birth-error' : undefined}
            className="min-h-11 rounded-xl border-2 border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
          />
          <button
            type="submit"
            className="pop-btn min-h-11 rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            계산하기
          </button>
        </div>
        {error && (
          <p id="birth-error" role="alert" className="text-sm font-semibold text-sky-300">
            {error}
          </p>
        )}
      </form>

      {stats && (
        <div aria-live="polite">
          <p className="text-sm text-slate-300">
            태어난 지 <strong className="text-amber-300">{stats.days.toLocaleString('ko-KR')}</strong>일째예요.
          </p>
          <ul className="mt-3 space-y-2">
            {rows.map((row) => (
              <li
                key={row.label}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl bg-slate-950/80 px-4 py-3"
              >
                <span className="text-sm text-slate-300">{row.label}</span>
                <span className="font-display text-lg text-amber-300">{row.value}</span>
                <span className="basis-full text-xs text-slate-300">{row.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl border-2 border-dashed border-slate-600 p-4 text-center">
        <p className="text-xs text-slate-300">이 화면을 연 뒤로 눈을 깜빡인 횟수(어림)</p>
        <p className="font-display mt-1 text-3xl text-amber-300">{blinksSince(seconds)}번</p>
      </div>

      <p className="text-xs leading-relaxed text-slate-300">
        모든 숫자는 평균을 가정한 어림값이라 실제와 다를 수 있어요. 그래서 쓸데없는 숫자예요.
      </p>
    </section>
  );
}
