'use client';

import { useEffect, useRef } from 'react';
import { drawLink } from '@/lib/link';

/** 앱과 웹 잇기. 안쪽은 public/link.js가 그린다. */
export default function LinkPanel() {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !('linkPanel' in window)) return;
    drawLink(el);
    const again = () => {
      if (!el.contains(document.activeElement)) drawLink(el);
    };
    window.addEventListener('link', again);
    return () => window.removeEventListener('link', again);
  }, []);
  return (
    <section
      ref={box}
      className="link surface space-y-3 rounded-2xl border-ink p-5 text-sm leading-relaxed text-[#514759] empty:hidden"
    />
  );
}
