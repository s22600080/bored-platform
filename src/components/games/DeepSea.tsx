'use client';

import React, { useMemo, useState } from 'react';
import {
  EXPLORATION_ZONES,
  ExplorationMode,
  ExplorationZone,
} from '@/data/explorationZones';
import { fx, vibrate } from '@/lib/feedback';

const MODE_META: Record<
  ExplorationMode,
  {
    label: string;
    metricLabel: string;
    min: number;
    max: number;
    defaultVal: number;
    step: number;
  }
> = {
  ocean: {
    label: '심해 탐험',
    metricLabel: '수심',
    min: 0,
    max: 11000,
    defaultVal: 120,
    step: 10,
  },
  space: {
    label: '우주 고도',
    metricLabel: '고도',
    min: 0,
    max: 384400,
    defaultVal: 400,
    step: 100,
  },
  underground: {
    label: '지하 깊이',
    metricLabel: '깊이',
    min: 0,
    max: 6371000,
    defaultVal: 500,
    step: 1000,
  },
};

function valueToSliderRatio(val: number, min: number, max: number): number {
  if (val <= min) return 0;
  if (val >= max) return 1000;
  const logMin = Math.log10(min + 1);
  const logMax = Math.log10(max + 1);
  const logVal = Math.log10(val + 1);
  return Math.round(((logVal - logMin) / (logMax - logMin)) * 1000);
}

function sliderRatioToValue(ratio: number, min: number, max: number): number {
  if (ratio <= 0) return min;
  if (ratio >= 1000) return max;
  const logMin = Math.log10(min + 1);
  const logMax = Math.log10(max + 1);
  const val = Math.pow(10, logMin + (ratio / 1000) * (logMax - logMin)) - 1;
  return Math.min(max, Math.max(min, Math.round(val)));
}

/** 해당 값 이상이 되는 가장 작은 슬라이더 위치 (반올림으로 이전 구간에 걸치는 것을 막는다) */
function posForValue(val: number, min: number, max: number): number {
  let p = valueToSliderRatio(val, min, max);
  while (p < 1000 && sliderRatioToValue(p, min, max) < val) p += 1;
  return p;
}

export default function DeepSea() {
  const [mode, setMode] = useState<ExplorationMode>('ocean');
  // 슬라이더 위치(0~1000)를 기준 상태로 둔다. 값에서 거꾸로 계산하면
  // 키보드 방향키 한 칸 이동이 반올림에 먹혀 슬라이더가 멈춰 버린다.
  const [pos, setPos] = useState<number>(() =>
    valueToSliderRatio(MODE_META.ocean.defaultVal, MODE_META.ocean.min, MODE_META.ocean.max)
  );
  const [visitedIds, setVisitedIds] = useState<string[]>(['ocean-sunlight']);

  const meta = MODE_META[mode];
  const zones = useMemo(
    () => EXPLORATION_ZONES.filter((z) => z.mode === mode),
    [mode]
  );

  const depthVal = sliderRatioToValue(pos, meta.min, meta.max);

  const currentZone: ExplorationZone = useMemo(() => {
    const matched = zones.find(
      (zone) => depthVal >= zone.minVal && depthVal <= zone.maxVal
    );
    return matched ?? zones[zones.length - 1];
  }, [zones, depthVal]);

  const updatePos = (nextPos: number, nextMode: ExplorationMode = mode) => {
    const nextMeta = MODE_META[nextMode];
    const clamped = Math.min(1000, Math.max(0, nextPos));
    setPos(clamped);

    const val = sliderRatioToValue(clamped, nextMeta.min, nextMeta.max);
    const hit = EXPLORATION_ZONES.find(
      (z) => z.mode === nextMode && val >= z.minVal && val <= z.maxVal
    );
    if (hit) {
      if (hit.id !== currentZone.id) {
        fx.zone();
        vibrate(14);
      }
      setVisitedIds((prev) => (prev.includes(hit.id) ? prev : [...prev, hit.id]));
    }
  };

  const handleModeChange = (nextMode: ExplorationMode) => {
    setMode(nextMode);
    const nextMeta = MODE_META[nextMode];
    updatePos(
      valueToSliderRatio(nextMeta.defaultVal, nextMeta.min, nextMeta.max),
      nextMode
    );
  };

  const sliderRatio = pos;

  return (
    <section className="mx-auto max-w-3xl space-y-6 pop rounded-3xl bg-slate-900 p-4 sm:p-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MODE_META) as ExplorationMode[]).map((key) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleModeChange(key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
                }`}
              >
                {MODE_META[key].label}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono text-slate-400">
          탐사 완료 구간: {visitedIds.length} / {EXPLORATION_ZONES.length}
        </span>
      </div>

      <div
        className="rounded-2xl border border-slate-800 p-6 transition-colors duration-300"
        style={{
          background: `linear-gradient(160deg, ${currentZone.accentHex}55 0%, #090d16 75%)`,
        }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
            {currentZone.subtitle}
          </span>
          <span className="rounded-lg bg-slate-950/70 px-3 py-1 font-mono text-sm font-bold text-white">
            {meta.metricLabel} {depthVal.toLocaleString()} {currentZone.unit}
          </span>
        </div>

        <h2 className="mt-2 text-2xl font-bold text-white">
          {currentZone.title}
        </h2>
        <p className="mt-1 text-xs font-mono text-slate-300">
          환경 조건: {currentZone.pressureOrTemp}
        </p>

        <p className="mt-4 text-sm leading-relaxed text-slate-100">
          {currentZone.summary}
        </p>

        <blockquote className="mt-4 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-xs leading-relaxed text-slate-200">
          관찰 로그: {currentZone.logNote}
        </blockquote>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span>
            {meta.min.toLocaleString()} {zones[0]?.unit}
          </span>
          <span className="font-semibold text-sky-300">
            로그 스케일 슬라이더로 {meta.metricLabel} 조절
          </span>
          <span>
            {meta.max.toLocaleString()} {zones[0]?.unit}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={1000}
          value={sliderRatio}
          aria-label={`${meta.metricLabel} 조절 슬라이더`}
          aria-valuetext={`${meta.metricLabel} ${depthVal.toLocaleString()} ${currentZone.unit}, ${currentZone.title}`}
          onChange={(e) => updatePos(Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-sky-400"
        />

        <div className="flex flex-wrap gap-2 pt-1">
          {zones.map((zone) => {
            const isCurrent = currentZone.id === zone.id;
            const isVisited = visitedIds.includes(zone.id);
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => updatePos(posForValue(zone.minVal, meta.min, meta.max))}
                className={`rounded-lg px-3 py-1.5 text-xs transition ${
                  isCurrent
                    ? 'bg-sky-400 font-bold text-slate-950'
                    : isVisited
                    ? 'bg-slate-800 text-slate-200 border border-slate-600'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {zone.title.split(' (')[0]}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
