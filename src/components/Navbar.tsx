'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUserProgress } from '@/hooks/useUserProgress';
import { supportsHaptics } from '@/lib/feedback';

interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: React.ReactNode;
}

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: '홈',
    short: '홈',
    icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" {...stroke} />,
  },
  {
    href: '/explore',
    label: '탐색',
    short: '탐색',
    icon: <path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" {...stroke} />,
  },
  {
    href: '/mission',
    label: '미션',
    short: '미션',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" {...stroke} />
        <path d="m8.5 12 2.4 2.4 4.6-4.8" {...stroke} />
      </>
    ),
  },
  {
    href: '/space',
    label: '나의 공간',
    short: '공간',
    icon: <path d="m12 3 2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.4 9.3l6-.9z" {...stroke} />,
  },
  {
    href: '/history',
    label: '나의 기록',
    short: '기록',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" {...stroke} />
        <path d="M12 7.5V12l3 2" {...stroke} />
      </>
    ),
  },
];

function ToggleButton({
  pressed,
  label,
  onClick,
  children,
}: {
  pressed: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={`${label} ${pressed ? '켜짐' : '꺼짐'}`}
      title={`${label} ${pressed ? '켜짐' : '꺼짐'}`}
      onClick={onClick}
      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
        pressed
          ? 'border-amber-400/40 bg-amber-400/12 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-amber-400/20'
          : 'border-white/[0.08] bg-slate-900/70 text-slate-400 hover:border-white/20 hover:text-slate-100'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const { hydrated, recentLogs, settings, setSetting } = useUserProgress();
  // 진동은 지원하는 기기에서만 버튼을 보여 준다
  const canVibrate = useSyncExternalStore(
    () => () => {},
    supportsHaptics,
    () => false
  );

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const count = hydrated ? recentLogs.length : 0;

  return (
    <>
      {/* 상단: 플로팅 글래스 헤더 */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-slate-950/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:rounded-xl"
          >
            <span className="font-display flex h-9 w-9 -rotate-6 items-center justify-center rounded-xl border border-amber-200/40 bg-gradient-to-br from-amber-300 to-amber-500 text-lg text-slate-950 shadow-[0_3px_0_#b88200,0_6px_16px_-4px_rgba(255,201,60,0.45)] transition-transform group-hover:rotate-0 group-hover:scale-105">
              ?
            </span>
            <span className="flex flex-col">
              <span className="font-display text-xl leading-none tracking-wide text-white">
                BORED?
              </span>
              <span className="hidden text-[10px] font-medium tracking-wider text-slate-400 sm:block">
                PLAYROOM · 120
              </span>
            </span>
          </Link>

          <nav
            aria-label="주요 메뉴"
            className="hidden items-center gap-1 rounded-2xl border border-white/[0.07] bg-slate-900/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-slate-950 shadow-[0_2px_10px_-2px_rgba(255,255,255,0.35)]'
                      : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    {item.icon}
                  </svg>
                  <span>{item.label}</span>
                  {item.href === '/history' && count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold ${
                        active
                          ? 'bg-slate-950/15 text-slate-950'
                          : 'bg-amber-400/15 text-amber-300'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ToggleButton
              pressed={settings.sound}
              label="소리"
              onClick={() => setSetting('sound', !settings.sound)}
            >
              <path
                d="M11 5 6 9H3v6h3l5 4z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {settings.sound ? (
                <path
                  d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="m16 9 5 6m0-6-5 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              )}
            </ToggleButton>
            {canVibrate && (
              <ToggleButton
                pressed={settings.haptics}
                label="진동"
                onClick={() => setSetting('haptics', !settings.haptics)}
              >
                <path
                  d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM3 8v8M21 8v8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {!settings.haptics && (
                  <path
                    d="m4 4 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                )}
              </ToggleButton>
            )}
          </div>
        </div>
      </header>

      {/* 하단: 모바일·설치 앱용 플로팅 탭 독 (게임 화면에서는 숨김) */}
      {!pathname.startsWith('/play') && (
        <nav
          aria-label="하단 메뉴"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-slate-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-5 px-2 py-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    aria-label={item.label}
                    className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition ${
                      active
                        ? 'bg-white/[0.07] text-amber-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                      {item.icon}
                    </svg>
                    <span>{item.short}</span>
                    {item.href === '/history' && count > 0 && (
                      <span className="absolute top-1.5 right-[18%] rounded-full bg-amber-400 px-1.5 font-mono text-[10px] leading-4 font-bold text-slate-950">
                        {count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}
