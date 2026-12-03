// 실행 요청의 엔진 · 어드민 키 칸 — 게임은 android · PC 항목에만, 웹 · 앱 · API 는 키만 싣는다 (도메인/인증 §7 adminKey)

import { describe, expect, it } from 'vitest';

import { 엔진칸 } from './engineField.js';

const 키 = { header: 'X-Admin-Key', value: 'xef-admin-key-0001' };

describe('엔진칸', () => {
  it('게임은 android · 윈도우 PC 항목에 엔진과 키를 싣고 다른 항목에는 아무것도 안 싣는다', () => {
    expect(엔진칸('GAME', 'android', 키)).toEqual({ engine: 'GAME', adminKey: 키 });
    expect(엔진칸('GAME', 'windows', 키)).toEqual({ engine: 'GAME', adminKey: 키 });
    expect(엔진칸('GAME', 'desktop', 키)).toEqual({});
  });

  it.each(['SCREEN', 'APP', 'API'])('%s 애플리케이션은 엔진 없이 키만 싣고, 키가 없으면 빈 칸이다', (kind) => {
    expect(엔진칸(kind, 'desktop', 키)).toEqual({ adminKey: 키 });
    expect(엔진칸(kind, 'android', 키)).toEqual({ adminKey: 키 });
    expect(엔진칸(kind, 'desktop', null)).toEqual({});
  });
});
