'use client';

import { useEffect } from 'react';
import { app } from '@/lib/app';

/** 운영 빌드에서만 서비스 워커를 등록해 오프라인 실행과 앱 설치를 가능하게 한다. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (app()) return; // 앱은 모든 파일을 안에 가지고 있다
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* 등록 실패해도 사이트는 그대로 동작한다 */
    });
  }, []);

  return null;
}
