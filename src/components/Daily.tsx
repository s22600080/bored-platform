'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { stampToday, syncApp, useDaily } from '@/hooks/useDaily';
import { useUserProgress } from '@/hooks/useUserProgress';
import { startLink } from '@/lib/link';
import { app, PLAY_URL, shareText } from '@/lib/app';
import { fx } from '@/lib/feedback';
import { SITE } from '@/lib/transfer';

const noop = () => () => {};
export const useInApp = () => useSyncExternalStore(noop, () => app() !== null, () => false);

function ShareButton({ text, className = '' }: { text: string; className?: string }) {
  const [said, setSaid] = useState('');
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/80 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:border-white/30 hover:bg-slate-800 ${className}`}
      onClick={async () => {
        const r = await shareText(text);
        setSaid(r === 'copied' ? '복사했어요. 붙여 넣어 보내세요' : r === 'failed' ? '공유하지 못했어요' : '');
      }}
    >
      <span role="status">{said || '친구에게 보내기'}</span>
    </button>
  );
}

/** 홈과 미션 화면의 오늘의 도전 */
export function DailyCard() {
  const d = useDaily();
  return (
    <section
      aria-label="오늘의 도전"
      className="surface relative min-h-48 overflow-hidden rounded-3xl p-5 sm:min-h-44 sm:p-6"
    >
      {/* 은은한 상단 스카이/민트 악센트 글로우 */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full blur-3xl ${
          d?.done ? 'bg-emerald-400/18' : 'bg-sky-400/18'
        }`}
      />
      {d && (
        <div className="relative flex h-full flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    d.done
                      ? 'border border-emerald-400/35 bg-emerald-400/15 text-emerald-300'
                      : 'border border-sky-400/35 bg-sky-400/15 text-sky-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      d.done ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                  />
                  {d.done ? '오늘 도장 완료' : '오늘의 도전'}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {d.challenge.duration}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-white sm:text-2xl">
                {d.challenge.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                {d.done
                  ? '오늘 도장을 찍었어요. 내일은 새로운 도전이 열려요.'
                  : d.challenge.description}
              </p>
            </div>

            <Link
              href="/play/streak-missions"
              className="group shrink-0 rounded-2xl border border-white/[0.08] bg-slate-950/90 px-4 py-3 text-center transition hover:border-amber-400/40"
              aria-label={`연속 ${d.run}일, 최고 ${d.best}일. 달력 보기`}
            >
              <span className="font-display block text-3xl leading-none text-amber-300 transition-transform group-hover:scale-105">
                {d.run}
              </span>
              <span className="mt-1 block text-[11px] font-semibold text-slate-400">
                일 연속
              </span>
            </Link>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/play/${d.challenge.slug}`}
              className={`pop-btn flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold text-slate-950 ${
                d.done
                  ? 'bg-emerald-400 [--sh:#059669]'
                  : 'bg-sky-400 [--sh:#0284c7]'
              }`}
            >
              <span>
                {d.done
                  ? '한 번 더 하기'
                  : d.run > 0
                  ? `${d.run + 1}일째 이어 가기`
                  : '도전 시작하기'}
              </span>
              <span aria-hidden="true">→</span>
            </Link>
            {d.done && (
              <ShareButton
                text={`오늘의 도전 '${d.challenge.title}' 했어요. ${d.run}일 연속! 같이 해 볼래요?\n${SITE}/play/${d.challenge.slug}/`}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

const STAY = 20;
/** 오늘의 도전을 하는 동안 위에 뜨는 띠. 결과가 나오거나 20초를 놀면 도장이 찍힌다. */
export function DailyStrip({ slug }: { slug: string }) {
  const d = useDaily();
  const mine = d?.challenge.slug === slug;
  const done = d?.done ?? false;
  const [now, setNow] = useState(false);

  useEffect(() => {
    if (!mine || done) return;
    const stamp = () => {
      stampToday();
      setNow(true);
      fx.gold();
    };
    let sec = 0;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      sec += 1;
      if (sec >= STAY) stamp();
    }, 1000);
    const result = (e: Event) => {
      if ((e as CustomEvent<string>).detail === slug) stamp();
    };
    window.addEventListener('bored:result', result);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('bored:result', result);
    };
  }, [mine, done, slug]);

  if (!d || !mine) return null;
  return (
    <div
      className={`mx-auto flex min-h-16 max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
        done
          ? 'border-emerald-400/35 bg-emerald-400/10'
          : 'border-sky-400/35 bg-sky-400/10'
      }`}
    >
      <p role="status" className="flex items-center gap-2 text-sm font-semibold text-slate-100">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            done ? 'bg-emerald-400' : 'animate-pulse bg-sky-400'
          }`}
        />
        <span>
          {done
            ? `${now ? '도장을 찍었어요!' : '오늘 도장을 찍었어요.'} ${d.run}일 연속`
            : '오늘의 도전이에요. 잠깐만 놀면 도장이 자동으로 찍혀요.'}
        </span>
      </p>
      {done && (
        <ShareButton
          text={`오늘의 도전 '${d.challenge.title}' 했어요. ${d.run}일 연속! 같이 해 볼래요?\n${SITE}/play/${slug}/`}
        />
      )}
    </div>
  );
}

/** 앱에서만: 도장이나 기록이 바뀔 때 위젯과 알림에 알린다. 웹에서는 아무것도 안 한다. */
export function AppSync() {
  const d = useDaily();
  const { recentLogs } = useUserProgress();
  const key = d ? `${d.today}${d.days.length}` : '';
  useEffect(() => {
    startLink();
  }, []);
  useEffect(() => {
    if (key) syncApp();
  }, [key, recentLogs.length]);
  return null;
}

interface Reminder {
  on: boolean;
  hour: number;
  minute: number;
  /** 사용자가 시스템 설정에서 알림을 막아 두었는가 */
  blocked: boolean;
}
const two = (n: number) => String(n).padStart(2, '0');

/** 앱에서만 보이는 알림·위젯 설정. 웹에서는 앱 안내(스토어 주소가 있을 때)만 보인다. */
export function AppPanel() {
  const inApp = useInApp();
  const [r, setR] = useState<Reminder | null>(null);
  const [said, setSaid] = useState('');

  useEffect(() => {
    if (!inApp) return;
    const load = () => {
      try {
        setR(JSON.parse(app()?.reminder() ?? 'null') as Reminder | null);
      } catch {
        setR(null);
      }
    };
    load();
    const names = ['bored:reminder', 'focus'];
    names.forEach((n) => window.addEventListener(n, load));
    return () => names.forEach((n) => window.removeEventListener(n, load));
  }, [inApp]);

  if (!inApp) {
    if (!PLAY_URL) return null;
    return (
      <section className="surface space-y-3 rounded-2xl p-5">
        <h2 className="text-base font-bold text-white">안드로이드 앱</h2>
        <p className="text-sm leading-relaxed text-slate-300">
          인터넷 없이도 모든 콘텐츠가 열리고, 홈 화면 위젯과 하루 한 번 알림을 쓸 수 있어요.
        </p>
        <a
          href={PLAY_URL}
          className="pop-btn inline-flex min-h-11 items-center rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 [--sh:#b88200]"
        >
          앱으로 받기
        </a>
      </section>
    );
  }
  if (!r) return null;
  const save = (on: boolean, hour: number, minute: number) => {
    setR({ ...r, on, hour, minute });
    app()?.setReminder(on, hour, minute);
  };
  return (
    <section className="surface space-y-4 rounded-2xl p-5">
      <h2 className="text-base font-bold text-white">알림과 위젯</h2>
      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 text-sm text-slate-100">
        <span>
          하루 한 번 도전 알림
          <span className="mt-0.5 block text-xs text-slate-400">
            그날 도장을 이미 찍었으면 울리지 않아요.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={r.on}
          onChange={(e) => save(e.target.checked, r.hour, r.minute)}
          className="h-6 w-6 shrink-0 accent-amber-400"
        />
      </label>
      {r.on && (
        <label className="flex min-h-12 items-center justify-between gap-4 text-sm text-slate-100">
          알림 시각
          <input
            type="time"
            required
            value={`${two(r.hour)}:${two(r.minute)}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(':').map(Number);
              if (Number.isInteger(h) && Number.isInteger(m)) save(true, h, m);
            }}
            className="min-h-11 rounded-xl border border-white/15 bg-slate-950 px-3 text-base [color-scheme:dark]"
          />
        </label>
      )}
      {r.blocked && (
        <p role="alert" className="text-sm text-amber-300">
          휴대폰 설정에서 이 앱의 알림이 꺼져 있어요. 설정에서 알림을 허용한 뒤 다시 켜 주세요.
        </p>
      )}
      <button
        type="button"
        onClick={() =>
          setSaid(
            app()?.addWidget()
              ? ''
              : '홈 화면을 길게 누르고 위젯 목록에서 BORED?를 골라 주세요.'
          )
        }
        className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-2 text-sm font-semibold text-slate-100 hover:border-white/30"
      >
        홈 화면에 위젯 놓기
      </button>
      {said && (
        <p role="status" className="text-sm text-slate-300">
          {said}
        </p>
      )}
    </section>
  );
}
