// 기기 성능에서 고를 케이스 목록과 프로시저 자동 포함 — 측정 시작과 결과의 「다시 실행」 확인이 같이 쓴다 (도메인/성능 §3.9 「기기 성능」)

import { 게임시나리오인가 } from '@platform/kit/protocol';

import { api, type CaseRow } from './api.js';

/** 한 번에 같이 보내는 페이지 요청 수. 서버 한 대에 케이스 조회가 몰리지 않게 묶는다 */
const 동시요청 = 4;

/**
 * 그 디바이스의 케이스만 고른다(모바일 게임 케이스도 android, PC 게임은 windows) — 서버도 아니면 거절한다. 목록은 쪽마다 50건이라 끝까지 받는다.
 * 첫 페이지로 전체 건수를 알고 나머지는 같이 요청한다. 한 페이지씩 기다리면 700건에 17초가 걸렸다 (2026-12-11 화면 점검)
 */
export async function 폰케이스들(prefix: string, platform: 'android' | 'windows' = 'android'): Promise<CaseRow[]> {
  const 첫 = await api.cases({ service: prefix, platform, page: 1 });
  const 모음: CaseRow[] = [...첫.items];
  const 쪽수 = 첫.items.length === 0 ? 1 : Math.ceil(첫.total / 첫.items.length);
  for (let 시작 = 2; 시작 <= 쪽수; 시작 += 동시요청) {
    const 쪽들 = Array.from({ length: Math.min(동시요청, 쪽수 - 시작 + 1) }, (_, i) => 시작 + i);
    for (const 쪽 of await Promise.all(쪽들.map((page) => api.cases({ service: prefix, platform, page })))) 모음.push(...쪽.items);
  }
  // 게임 시나리오(-GS-)는 기기 성능에 안 쓴다 — 서버도 거절한다 (공통/3-공유계약 「게임 시나리오 도구」)
  return 한대케이스들(모음).filter((c) => !게임시나리오인가(c.tcId));
}

/**
 * 디바이스 한 대로 실행할 수 있는 케이스만 — 멀티 디바이스 케이스와 그 케이스(활성)가 든 프로시저의 케이스를 뺀다. 프로시저는 통째로 돈다.
 * 디바이스 성능 · 호환성 케이스 추가 창이 같이 쓴다. 서버도 거절한다 (도메인/성능 §3.9 "기기 성능" · 호환성 §3.13 "고를 수 있는 케이스")
 */
export function 한대케이스들(모음: readonly CaseRow[]): CaseRow[] {
  const 멀티프로시저 = new Set(모음.filter((c) => c.devices === 2 && c.procId != null && c.isActive !== false).map((c) => c.procId));
  return 모음.filter((c) => c.devices !== 2 && !(c.procId != null && 멀티프로시저.has(c.procId)));
}

/** 고른 케이스가 든 테스트 프로시저는 케이스 전부가 돈다 — 서버가 펼치는 것을 화면이 먼저 보인다. 상한은 고른 케이스만 센다 */
export function 자동포함(케이스들: CaseRow[], 고른: string[]) {
  const 활성 = (c: CaseRow) => c.procId != null && c.isActive !== false;
  const 프로시저 = new Set(케이스들.filter((c) => 고른.includes(c.tcId) && 활성(c)).map((c) => c.procId));
  const 인가 = (c: CaseRow) => !고른.includes(c.tcId) && 활성(c) && 프로시저.has(c.procId);
  return { 있나: 프로시저.size > 0, 인가, 수: 케이스들.filter(인가).length };
}
