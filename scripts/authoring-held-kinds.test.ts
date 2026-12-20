// 남은 보류를 갈래로 세는 순수 함수 검사 (도메인/작성 §3.6 「★ 보류 케이스」 「애초에 안 나오게」)
import { describe, expect, it } from 'vitest';

import { 보류갈래, 보류경고 } from './authoring-held-kinds.js';

const 케이스 = (tcId: string, held?: string) => (held === undefined ? { tcId } : { tcId, held });

describe('보류갈래', () => {
  it('판정 불가 · 값 다름 · 그 밖으로 가르고, 서버 탓 · 자료 어긋남은 세지 않는다', () => {
    expect(보류갈래('판정 불가 — 토스트가 사라지는 시간이 기획서에 없다')).toBe('판정 불가');
    expect(보류갈래('보류 — 검증 실패: 상품 상세 응답에 이미지 칸이 있다')).toBe('값 다름');
    expect(보류갈래('보류 — Error: 검증 실패: 금액이 49,999원이다')).toBe('값 다름');
    expect(보류갈래('보류 — 후보가 정확히 5개인 검색어가 상품 데이터에 없다')).toBe('그 밖');
    expect(보류갈래('보류 — 서버 오류(5xx): POST /api/cart 500')).toBeNull();
    expect(보류갈래('보류 — 끊김: GET /api/products')).toBeNull();
    expect(보류갈래('판정 불가 — 자료 어긋남: 기획서 6초 · 메일 4초')).toBeNull();
    expect(보류갈래('판정 불가(자료 어긋남: 기획서 6초 · 메일 4초)')).toBeNull();
  });

  it('실행 명령이 Fail 누적 3번으로 제외한 보류(3번 Fail(…))는 괄호 안 오류 줄로 가른다 (ARL D10)', () => {
    expect(보류갈래('보류 — 3번 Fail(서버 오류(5xx): POST /api/cart 500)')).toBeNull();
    expect(보류갈래('보류 — 3번 Fail(끊김: GET /api/products)')).toBeNull();
    expect(보류갈래('보류 — 3번 Fail(Error: 검증 실패: 금액이 49,999원이다)')).toBe('값 다름');
    expect(보류갈래('보류 — 3번 Fail(locator.click: Timeout 30000ms exceeded)')).toBe('그 밖');
    expect(보류갈래('보류 — 최종 확인 2번째 Fail(Error: 검증 실패: 금액이 49,999원이다)')).toBe('값 다름');
    expect(보류갈래('보류 — 남은 Fail(Error: 검증 실패: 금액이 49,999원이다)')).toBe('값 다름');
    expect(보류갈래('보류 — 남은 Fail(서버 오류(5xx): POST /api/cart 500)')).toBeNull();
  });

  it('데이터끼리 비교는 사람이 고를 보류라 세지 않는다', () => {
    expect(보류갈래('판정 불가 — 데이터끼리 비교: 출현기 표 · 웨이브 표')).toBeNull();
    expect(보류갈래('판정 불가 — 화면 없음: 데이터끼리 비교 창이 안 뜬다')).toBe('판정 불가');
  });

  it('버그로 보임 보류는 결함으로 보임으로 센다. 보류하지 않고 Fail 인 채 [결함 판정]에 보낸다 (2026-12-20 사용자 · D8)', () => {
    expect(보류갈래('판정 불가 — 버그로 보임: 세계수 체력이 0 아래로 내려간다')).toBe('결함으로 보임');
    expect(보류갈래('판정 불가(버그로 보임: 세계수 체력이 0 아래로 내려간다)')).toBe('결함으로 보임');
    expect(보류갈래('판정 불가 — 결함으로 보임: 세계수 체력이 0 아래로 내려간다')).toBe('결함으로 보임');
    const 줄 = 보류경고([케이스('BRMO-FN-001', '판정 불가 — 버그로 보임: 세계수 체력이 0 아래로 내려간다')]);
    expect(줄).toHaveLength(1);
    expect(줄[0]).toMatch(/^결함으로 보임 1건 — 보류하지 않고/);
    expect(줄[0]).toContain('BRMO-FN-001');
  });
});

describe('보류경고', () => {
  it('갈래마다 한 줄에 tcId 를 모으고, 보류가 없으면 빈 목록이다', () => {
    const 글들 = [
      케이스('MKA-FN-337', '판정 불가 — 토스트가 사라지는 시간이 기획서에 없다'),
      케이스('MKT-FN-457', '보류 — 검증 실패: 상품 상세 응답에 이미지 칸이 있다'),
      케이스('MKT-FN-464', '보류 — 맞는 상품이 정확히 5개인 검색어가 대상 서버 자료에 없다'),
      케이스('MKT-FN-465', '보류 — 앱 응답을 늦출 길이 없다'),
      케이스('MKT-FN-466', '보류 — 끊김: GET /api/products'),
      케이스('MKT-FN-467'),
    ];
    const 줄들 = 보류경고(글들);
    expect(줄들).toHaveLength(3);
    expect(줄들[0]).toMatch(/^판정 불가 1건 — .*: MKA-FN-337$/);
    expect(줄들[1]).toMatch(/^값 다름 1건 — .*: MKT-FN-457$/);
    expect(줄들[2]).toMatch(/^그 밖 2건 — .*: MKT-FN-464 · MKT-FN-465$/);
    expect(보류경고([케이스('MKT-FN-467')])).toEqual([]);
  });

  it('볼 tcId 를 주면 그 케이스만 센다', () => {
    const 글들 = [케이스('MKT-FN-001', '판정 불가 — 기준 없음'), 케이스('MKT-FN-002', '판정 불가 — 기준 없음')];
    expect(보류경고(글들, new Set(['MKT-FN-002']))).toEqual([expect.stringMatching(/^판정 불가 1건 — .*: MKT-FN-002$/)]);
  });
});

describe('보류갈래 — 실행 못 함', () => {
  it('디바이스에서 한 번도 실행하지 못해 단 보류는 환경 탓이라 세지 않는다 (계획 3번)', () => {
    expect(보류갈래('보류 — 실행 못 함(디바이스를 할당하지 못함)')).toBeNull();
    expect(보류경고([케이스('G-FN-001', '보류 — 실행 못 함(앱 설치 실패)')])).toEqual([]);
  });
});
