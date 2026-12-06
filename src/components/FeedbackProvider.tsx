'use client';

import { useEffect } from 'react';
import { useUserProgress } from '@/hooks/useUserProgress';
import { configureFeedback, fx, vibrate } from '@/lib/feedback';

/**
 * 저장된 소리·진동 설정을 손맛 라이브러리에 알리고,
 * 모든 버튼·링크에 아주 작은 틱과 진동을 입힌다.
 * (자체 효과가 있는 곳은 data-nofx 로 제외)
 */
export default function FeedbackProvider() {
  const { settings } = useUserProgress();

  useEffect(() => {
    configureFeedback(settings);
  }, [settings]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const el = target.closest('button, a[href], [role="button"]');
      if (!el || el.closest('[data-nofx]')) return;
      if (el instanceof HTMLButtonElement && el.disabled) return;
      fx.tap();
      vibrate(6);
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => document.removeEventListener('pointerdown', onPointerDown, { capture: true });
  }, []);

  return null;
}
