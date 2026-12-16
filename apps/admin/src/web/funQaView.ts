// fun QA 리포트 화면의 계산 — 전체 표의 열과 막대 폭 (도메인/게임 §3.10 「fun QA 작성」 결정 42)

import type { 리포트막대, 리포트스테이지, 리포트항목, 펀QA리포트 } from '../authoring/funQa.js';

/** 이 횟수보다 적게 시뮬레이션해서 측정한 값은 「횟수 적음」 꼬리표를 단다 */
export const 적은횟수 = 3;

/**
 * 전체 표의 열 — 지표 이름이 두 스테이지를 넘게 나오면 열이 된다. 모든 스테이지가 같은 이름을 쓰라는 약속이 없어서
 * (무엇을 잴지는 AI 가 정한다) 이름으로 모으고, 처음 나온 차례를 지킨다
 */
export function 표열(리포트: 펀QA리포트): string[] {
  const 곳들 = new Map<string, Set<string>>();
  for (const it of 리포트.items) 곳들.set(it.name, (곳들.get(it.name) ?? new Set<string>()).add(it.stage));
  return [...곳들].filter(([, 곳]) => 곳.size > 2).map(([이름]) => 이름);
}

/** 그 스테이지 · 그 이름의 첫 항목. 같은 이름이 스테이지에 둘이면 먼저 나온 것을 보인다 */
export const 칸항목 = (리포트: 펀QA리포트, 스테이지: string, 이름: string): 리포트항목 | undefined =>
  리포트.items.find((it) => it.stage === 스테이지 && it.name === 이름);

export const 스테이지항목 = (리포트: 펀QA리포트, 스테이지: string): 리포트항목[] => 리포트.items.filter((it) => it.stage === 스테이지);

/** 막대 길이(%). 가장 큰 값이 꽉 찬다 — 값이 전부 0 이면 0 이다 */
export function 막대폭(막대들: readonly 리포트막대[], 막대: 리포트막대): number {
  const 가장큰 = Math.max(...막대들.map((b) => b.value));
  return 가장큰 > 0 ? Math.round((막대.value / 가장큰) * 100) : 0;
}

export const 플레이합 = (스테이지들: readonly 리포트스테이지[]): number => 스테이지들.reduce((합, 곳) => 합 + 곳.plays, 0);
