'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useInApp } from '@/components/Daily';
import LinkPanel from '@/components/LinkPanel';
import { useUserProgress } from '@/hooks/useUserProgress';
import { APP_ID, PLAY_URL, shareText } from '@/lib/app';
import { findCode, MAX_LINK, pack, SITE, unpack } from '@/lib/transfer';

interface Found {
  text: string;
  logs: number;
  favorites: number;
  days: number;
}
const main =
  'pop-btn flex min-h-12 w-full items-center justify-center rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 [--sh:#b88200] disabled:opacity-40';
const sub =
  'flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 bg-slate-950/90 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:border-white/30 hover:bg-slate-800';

async function open(code: string): Promise<Found | null> {
  try {
    const text = await unpack(code);
    const o = JSON.parse(text);
    if (o?.app !== 'bored-platform' || typeof o.data !== 'object' || !o.data) return null;
    const size = (v: unknown) => (Array.isArray(v) ? v.length : 0);
    return {
      text,
      logs: size(o.data.recentLogs),
      favorites: size(o.data.favorites),
      days: size(o.games?.streak?.days),
    };
  } catch {
    return null;
  }
}

export default function MovePage() {
  const inApp = useInApp();
  const { exportData, importData, undoClear, canUndo } = useUserProgress();
  const [found, setFound] = useState<Found | null>(null);
  const [said, setSaid] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const look = async (raw: string) => {
    const code = findCode(raw);
    const f = code ? await open(code) : null;
    setFound(f);
    setSaid(f ? '' : '옮기기 링크를 읽지 못했어요. 링크가 끝까지 복사됐는지 확인해 주세요.');
  };

  useEffect(() => {
    const fromHash = () => {
      if (!window.location.hash.includes('d=')) return;
      const raw = window.location.hash;
      // 기록이 든 주소가 방문 기록에 남지 않게 지운다
      window.history.replaceState(window.history.state, '', window.location.pathname);
      void look(raw);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  const make = async (): Promise<string | null> => {
    if (typeof CompressionStream === 'undefined') {
      setSaid('이 브라우저에서는 링크를 만들 수 없어요. 나의 기록에서 백업 파일을 써 주세요.');
      return null;
    }
    const code = await pack(JSON.stringify(JSON.parse(exportData())));
    if (code.length > MAX_LINK) {
      setSaid('기록이 많아서 링크에 다 담기지 않아요. 나의 기록에서 백업 파일로 옮겨 주세요.');
      return null;
    }
    return code;
  };
  const send = async () => {
    setBusy(true);
    const code = await make();
    if (code) {
      const r = await shareText(`${SITE}/move/#d=${code}`);
      setSaid(
        r === 'copied'
          ? '링크를 복사했어요. 옮길 기기로 보내서 열어 주세요.'
          : r === 'failed'
          ? '링크를 보내지 못했어요. 나의 기록에서 백업 파일을 써 주세요.'
          : ''
      );
    }
    setBusy(false);
  };
  /** 휴대폰 웹에서 앱으로 바로. 앱이 없으면 스토어로 간다. */
  const toApp = async () => {
    setBusy(true);
    const code = await make();
    if (code)
      window.location.href = `intent://bored-platform.vercel.app/move/#d=${code}#Intent;scheme=https;package=${APP_ID};S.browser_fallback_url=${encodeURIComponent(PLAY_URL)};end`;
    setBusy(false);
  };

  return (
    <main className="app-page mx-auto max-w-xl space-y-6 px-4 py-6 text-ink sm:py-8">
      <header className="surface space-y-2 rounded-3xl p-6">
        <p className="font-mono text-xs font-bold tracking-wider text-sky-400 uppercase">
          SYNC &amp; TRANSFER
        </p>
        <h1 className="text-2xl font-extrabold text-white">앱과 웹 잇기</h1>
        <p className="text-sm leading-relaxed text-slate-300">
          잇기를 켜 두면 기록이 계속 맞춰져요. 한 번만 옮기고 싶으면 아래의 링크를 쓰세요. 둘 다 가입이 필요 없어요.
        </p>
      </header>

      {found && (
        <section className="surface space-y-4 rounded-3xl border-sky-400/50 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-white">기록을 찾았어요</h2>
          <p className="text-sm leading-relaxed text-slate-200">
            해 본 콘텐츠 {found.logs}개, 즐겨찾기 {found.favorites}개, 도장 {found.days}개. 지금 이 기기의 기록과 합쳐요. 최고 기록은 더 좋은 쪽이 남아요.
          </p>
          <button
            type="button"
            className={main}
            onClick={() => {
              const r = importData(found.text, 'merge');
              window.dispatchEvent(new Event('bored:daily'));
              setSaid(r.message);
              if (r.ok) setFound(null);
            }}
          >
            이 기기의 기록과 합치기
          </button>
          <button type="button" className={sub} onClick={() => setFound(null)}>
            취소
          </button>
        </section>
      )}

      <div role="status" className="space-y-3 empty:hidden">
        {said && (
          <p className="rounded-2xl border border-amber-400/35 bg-amber-400/10 p-4 text-sm text-amber-200">
            {said}
          </p>
        )}
        {canUndo && !found && (
          <button
            type="button"
            className={sub}
            onClick={() => {
              undoClear();
              window.dispatchEvent(new Event('bored:daily'));
              setSaid('합치기 전으로 되돌렸어요.');
            }}
          >
            되돌리기
          </button>
        )}
      </div>

      <LinkPanel />

      <section className="surface space-y-3 rounded-3xl p-5 sm:p-6">
        <h2 className="text-lg font-bold text-white">링크로 한 번 옮기기</h2>
        <p className="text-sm leading-relaxed text-slate-300">
          기록은 링크 안에만 담기고 서버에 저장되지 않아요. 링크를 받은 사람은 내 기록을 볼 수 있으니 나에게만 보내세요.{' '}
          {inApp
            ? '링크를 나에게 보내고, 컴퓨터나 다른 휴대폰에서 열어 주세요.'
            : '링크를 나에게 보내고, 옮길 기기에서 열어 주세요.'}
        </p>
        <button type="button" className={main} disabled={busy} onClick={send}>
          옮기기 링크 보내기
        </button>
        {!inApp && PLAY_URL && (
          <button type="button" className={sub} disabled={busy} onClick={toApp}>
            이 휴대폰의 앱으로 바로 보내기
          </button>
        )}
      </section>

      <section className="surface space-y-3 rounded-3xl p-5 sm:p-6">
        <h2 className="text-lg font-bold text-white">링크 받기</h2>
        <label className="block space-y-2 text-sm text-slate-300">
          받은 링크를 붙여 넣어 주세요.
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-white/15 bg-slate-950/90 p-3 text-base text-slate-100 focus:border-sky-400/70 focus:outline-none"
          />
        </label>
        <button
          type="button"
          className={sub}
          disabled={!text.trim()}
          onClick={() => {
            void look(text);
            setText('');
          }}
        >
          기록 확인하기
        </button>
      </section>

      <p className="text-sm">
        <Link
          href="/history"
          className="inline-flex min-h-11 items-center text-slate-300 underline underline-offset-4 hover:text-white"
        >
          ← 나의 기록으로 돌아가기
        </Link>
      </p>
    </main>
  );
}
