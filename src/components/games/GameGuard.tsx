'use client';

import React from 'react';

/** 게임 하나가 멈춰도 사이트 전체가 하얘지지 않게 막는다. */
export default class GameGuard extends React.Component<{ children: React.ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-2xl space-y-4 rounded-2xl border-2 border-dashed border-ink bg-paper p-6 text-center text-sm">
        <p>게임을 여는 중에 문제가 생겼어요.</p>
        <button type="button" className="pop-btn min-h-11 rounded-2xl bg-limepop px-5 font-bold text-ink" onClick={() => this.setState({ broken: false })}>
          다시 열기
        </button>
        <p className="text-[#514759]">계속되면 나의 기록에서 백업한 뒤 초기화해 보세요.</p>
      </div>
    );
  }
}
