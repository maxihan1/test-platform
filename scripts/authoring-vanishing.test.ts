// 사라지는 문구 공용 기준 — 확인 문장 가르기 · 못 읽음 판정 · 이번 부름 집계 줄
import { describe, expect, it } from 'vitest';

import type { 돌린판 } from './authoring-gate3.js';
import { 사라지는문구확인인가, 사라진문구말 } from './authoring-vanishing.js';

const 판 = (시작: number, 덧: Partial<돌린판>): 돌린판 => ({ 기록: 'gate3-app-1', 시작, 느림: false, 끝: false, 상태들: [], 시간들: [], 오류: null, ...덧 });

describe('사라지는 문구 기준', () => {
  it('스낵바 · 토스트 · 진행 창이 뜨는 확인만 고르고 안 뜬다 · 사라진다는 뺀다', () => {
    expect(사라지는문구확인인가('"고정됨" 스낵바가 노출된다')).toBe(true);
    expect(사라지는문구확인인가('"저장 중…" 진행 창이 노출된다')).toBe(true);
    expect(사라지는문구확인인가('스낵바가 사라진다')).toBe(false);
    expect(사라지는문구확인인가('[홈] 화면이 노출된다')).toBe(false);
  });

  it('이번 부름에 사라지는 문구만 못 읽은 케이스를 한 줄로 모으고 없으면 null 이다', () => {
    const 판들 = new Map<string, 돌린판[]>([
      ['mda/MDA-TP-001.spec.ts\0p1', [판(5, { 케이스들: [{ tcId: 'MDA-FN-A-001', 상태: '초록', 오류: null, 사라진문구: '"고정됨" 스낵바가 노출된다' }] }), 판(1, { 케이스들: [{ tcId: 'MDA-FN-A-009', 상태: '초록', 오류: null, 사라진문구: '앞 부름' }] })]],
      ['mda/MDA-FN-B-002.spec.ts\0p1', [판(6, { 사라진문구: '"저장 중…" 진행 창이 노출된다' })]],
    ]);
    const 말 = 사라진문구말(판들, 3) ?? '';
    expect(말).toMatch(/^사라지는 문구 못 읽음 2건/);
    expect(말).toContain('MDA-FN-A-001("\\"고정됨\\" 스낵바가 노출된다")'.replace(/\\"/g, '"'));
    expect(말).toContain('MDA-FN-B-002(');
    expect(말).not.toContain('MDA-FN-A-009');
    expect(사라진문구말(판들, 10)).toBeNull();
  });
});
