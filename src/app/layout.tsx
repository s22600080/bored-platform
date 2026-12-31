import type { Metadata, Viewport } from 'next';
import '@fontsource/black-han-sans/korean-400.css';
import '@fontsource/black-han-sans/latin-400.css';
import './globals.css';
import './paper-arcade.css';
import Navbar from '@/components/Navbar';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { KEEP } from '@/lib/keep';
import { AppSync } from '@/components/Daily';
import FeedbackProvider from '@/components/FeedbackProvider';

export const metadata: Metadata = {
  title: 'BORED? — 심심할 틈 없는 아케이드',
  description:
    '짧은 1분 장난감부터 추리, 탐험, 미니게임까지 지금 상황에 맞는 활동을 바로 시작하는 인터랙티브 웹 플랫폼',
  applicationName: 'BORED?',
  openGraph: {
    type: 'website',
    url: 'https://bored-platform.vercel.app/',
    title: 'BORED?',
    description: '심심할 때 바로 즐기는 미니게임',
    images: [{ url: 'https://bored-platform.vercel.app/og.jpg', width: 1200, height: 630 }],
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'BORED?', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#faf7ed',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        {/* 화면이 기록을 읽기 전에 돌아야 한다 */}
        <script dangerouslySetInnerHTML={{ __html: KEEP }} />
        {/* 화면이 켜지자마자 잇기를 시작하므로 미루지 않는다 */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/link.js" />
      </head>
      <body className="min-h-screen overflow-x-hidden bg-paper text-ink antialiased selection:bg-limepop selection:text-ink">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-limepop focus:px-4 py-2 focus:text-sm focus:font-bold focus:text-ink focus:shadow-lg"
        >
          본문 바로가기
        </a>
        <Navbar />
        {/* 모바일에서는 하단 탭 바 높이만큼 비워 둔다 */}
        <div id="main" className="pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-10">
          {children}
        </div>
        <ServiceWorkerRegister />
        <FeedbackProvider />
        <AppSync />
      </body>
    </html>
  );
}
