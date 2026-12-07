// QA 리포트 안정화 줄의 출처 차례 — 윈도우 PC 게임은 크래시 줄을 적지 않는다 (도메인/안정화 §3.15 결정 15)
import { describe, expect, it } from 'vitest';

import { 안정화출처들 } from './qaReportSummary.js';

describe('안정화출처들', () => {
  it('Android 게임은 Exception · 크래시 둘을 적고 크래시가 0 이어도 적는다', () => {
    expect(안정화출처들('GAME', 0)).toEqual(['GAME_EXCEPTION', 'GAME_CRASH']);
  });

  it('윈도우 PC 게임(집계 줄 crashes null)은 크래시 줄을 뺀다', () => {
    expect(안정화출처들('GAME', null)).toEqual(['GAME_EXCEPTION']);
  });

  it('웹은 crashes 가 늘 null 이어도 셋 그대로다', () => {
    expect(안정화출처들('SCREEN', null)).toEqual(['WEB_PAGEERROR', 'WEB_CONSOLE', 'WEB_NETWORK']);
  });
});
