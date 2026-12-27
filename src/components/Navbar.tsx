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
      className={`flex size-11 items-center justify-center rounded-md border border-ink transition-colors ${
        pressed
          ? 'bg-limepop text-ink hover:bg-[#e6ff9f]'
          : 'bg-paper text-ink hover:bg-[#ede8ff]'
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
      <header className="paper-ui sticky top-0 z-40 border-b border-ink bg-paper pt-[env(safe-area-inset-top)] text-ink">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-2.5 sm:px-8 lg:px-10">
          <Link
            href="/"
            className="group flex min-h-11 items-center gap-2.5 focus-visible:rounded-md"
          >
            <span aria-hidden="true" className="grid size-9 -rotate-6 place-items-center rounded-md border border-ink bg-limepop font-mono text-xl font-black shadow-[2px_2px_0_#211d25] transition-transform group-hover:rotate-0">
              ✳
            </span>
            <span className="flex flex-col">
              <span className="text-[1.6rem] leading-none font-black tracking-[-.09em]">
                BORED?
              </span>
              <span className="hidden font-mono text-xs font-bold tracking-wide text-[#5935ad] sm:block">
                PLAY ARCADE
              </span>
            </span>
          </Link>

          <nav
            aria-label="주요 메뉴"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-1.5 rounded-md border px-2.5 text-sm font-bold transition-colors lg:px-3.5 ${
                    active
                      ? 'border-ink bg-limepop text-ink'
                      : 'border-transparent text-ink hover:bg-[#ede8ff]'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    {item.icon}
                  </svg>
                  <span>{item.label}</span>
                  {item.href === '/history' && count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-xs leading-none font-bold ${
                        active
                          ? 'bg-ink text-paper'
                          : 'bg-[#ede8ff] text-[#5935ad]'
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
          className="paper-ui fixed inset-x-0 bottom-0 z-40 border-t border-ink bg-paper pb-[env(safe-area-inset-bottom)] text-ink md:hidden"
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
                    className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-sm font-semibold transition ${
                      active
                        ? 'bg-limepop text-ink'
                        : 'text-ink hover:bg-[#ede8ff]'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                      {item.icon}
                    </svg>
                    <span>{item.short}</span>
                    {item.href === '/history' && count > 0 && (
                      <span className="absolute top-0 right-0 rounded-full bg-ink px-1.5 font-mono text-xs leading-4 font-bold text-white">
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
