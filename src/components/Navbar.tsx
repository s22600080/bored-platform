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
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

const NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: '홈',
    short: '홈',
    icon: <path d="M3 10.5 12 3l9 7.5V21H3z" {...stroke} />,
  },
  {
    href: '/explore',
    label: '콘텐츠 탐색',
    short: '탐색',
    icon: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" {...stroke} />,
  },
  {
    href: '/mission',
    label: '오늘의 미션',
    short: '미션',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" {...stroke} />
        <path d="m8.5 12 2.5 2.5 4.5-5" {...stroke} />
      </>
    ),
  },
  {
    href: '/space',
    label: '나의 공간',
    short: '공간',
    icon: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" {...stroke} />,
  },
  {
    href: '/history',
    label: '나의 기록',
    short: '기록',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" {...stroke} />
        <path d="M12 7v5l3 2" {...stroke} />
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
      className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 transition ${
        pressed
          ? 'border-amber-400 bg-amber-400/15 text-amber-300'
          : 'border-slate-700 text-slate-400 hover:text-white'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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
      {/* 상단: 로고 + (넓은 화면) 메뉴 */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link
            href="/"
            className="font-display flex items-center gap-2 text-xl text-white"
          >
            <span className="-rotate-6 rounded-lg border-2 border-slate-950 bg-amber-400 px-2 py-0.5 text-sm text-slate-950 shadow-[2px_2px_0_0_#ff6b9d]">
              ?
            </span>
            <span>BORED?</span>
          </Link>

          <nav aria-label="주요 메뉴" className="ml-4 hidden items-center gap-1.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.href === '/history' && count > 0 && (
                    <span
                      className={`rounded-full px-1.5 font-mono text-[10px] ${
                        active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ToggleButton
              pressed={settings.sound}
              label="소리"
              onClick={() => setSetting('sound', !settings.sound)}
            >
              <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              {settings.sound ? (
                <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </ToggleButton>
            {canVibrate && (
              <ToggleButton
                pressed={settings.haptics}
                label="진동"
                onClick={() => setSetting('haptics', !settings.haptics)}
              >
                <path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM3 8v8M21 8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                {!settings.haptics && (
                  <path d="m4 4 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                )}
              </ToggleButton>
            )}
          </div>
        </div>
      </header>

      {/* 하단: 모바일·설치 앱용 탭 바 (엄지로 닿는 위치, 터치 영역 56px) */}
      {/* 게임 화면에서는 숫자판과 방향 단추를 가리지 않게 숨긴다. 위쪽 '← 콘텐츠 탐색으로'가 있다. */}
      {!pathname.startsWith('/play') && <nav
        aria-label="하단 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                    active ? 'text-sky-300' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                    {item.icon}
                  </svg>
                  <span>{item.short}</span>
                  {item.href === '/history' && count > 0 && (
                    <span className="absolute top-1.5 right-[22%] rounded-full bg-amber-400 px-1.5 font-mono text-[10px] font-bold text-slate-950">
                      {count}
                    </span>
                  )}
                  {active && (
                    <span className="absolute top-0 h-0.5 w-8 rounded-full bg-sky-400" aria-hidden="true" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>}
    </>
  );
}
