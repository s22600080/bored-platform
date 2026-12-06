'use client';

import React, { useEffect, useRef, useState } from 'react';
import { startAmbient, stopAmbient } from '@/lib/feedback';

type AmbientTheme = 'rain' | 'embers';

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface Ember {
  x: number;
  y: number;
  vy: number;
  drift: number;
  size: number;
  alpha: number;
}

export default function ZoneOut() {
  const [theme, setTheme] = useState<AmbientTheme>('rain');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ambient, setAmbient] = useState(false);

  // 빗소리·모닥불 소리 (켰을 때만, 나갈 때 자동으로 꺼짐)
  useEffect(() => {
    if (!ambient) return;
    startAmbient(theme);
    return () => stopAmbient();
  }, [ambient, theme]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 화면에 보이는 크기에 맞춰 그려서 좁은 화면에서도 파동이 찌그러지지 않게 한다
    const width = canvas.clientWidth || 640;
    const height = canvas.clientHeight || 280;
    canvas.width = width;
    canvas.height = height;

    let animId = 0;
    const ripples: Ripple[] = [];
    const embers: Ember[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0.25 + Math.random() * 0.45,
      drift: (Math.random() - 0.5) * 0.4,
      size: 1.5 + Math.random() * 2.5,
      alpha: 0.25 + Math.random() * 0.6,
    }));

    let frameCount = 0;

    const render = () => {
      frameCount += 1;

      if (!paused) {
        if (theme === 'rain' && frameCount % 22 === 0) {
          ripples.push({
            x: 40 + Math.random() * (width - 80),
            y: 35 + Math.random() * (height - 70),
            radius: 2,
            maxRadius: 34 + Math.random() * 28,
            alpha: 0.7,
          });
        }
      }

      ctx.fillStyle = theme === 'rain' ? '#07111e' : '#140c08';
      ctx.fillRect(0, 0, width, height);

      if (theme === 'rain') {
        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const r = ripples[i];
          if (!paused) {
            r.radius += 0.45;
            r.alpha = Math.max(0, 0.7 * (1 - r.radius / r.maxRadius));
          }
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(125, 211, 252, ${r.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          if (r.radius >= r.maxRadius) {
            ripples.splice(i, 1);
          }
        }
      } else {
        for (const e of embers) {
          if (!paused) {
            e.y -= e.vy;
            e.x += Math.sin(frameCount * 0.02 + e.y * 0.03) * e.drift;
            if (e.y < -10) {
              e.y = height + 10;
              e.x = Math.random() * width;
            }
          }
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(251, 146, 60, ${e.alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [theme, paused]);

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  return (
    <section className="mx-auto max-w-2xl space-y-5 pop rounded-2xl bg-slate-900 p-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">멍 때리기 화면</h2>
          <p className="text-xs text-slate-400">
            아무 목표 없이 화면의 움직임만 바라보는 휴식 모드입니다.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-slate-200">
            {mins}:{secs}
          </span>
          <button
            type="button"
            aria-pressed={ambient}
            onClick={() => setAmbient((a) => !a)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            {ambient ? '소리 끄기' : '소리 켜기'}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            {paused ? '재개' : '일시정지'}
          </button>
        </div>
      </header>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTheme('rain')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
            theme === 'rain'
              ? 'bg-sky-400 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
          }`}
        >
          빗방울 파동
        </button>
        <button
          type="button"
          onClick={() => setTheme('embers')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
            theme === 'embers'
              ? 'bg-amber-400 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
          }`}
        >
          잔잔한 불빛
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800">
        <canvas
          ref={canvasRef}
          aria-label="멍 때리기 애니메이션 캔버스"
          className="h-[240px] w-full object-cover sm:h-[280px]"
        />
      </div>
    </section>
  );
}
