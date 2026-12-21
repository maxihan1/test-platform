// AI 구조화 설계의 타입과 상수 — 작성 AI 가 내는 JSON 형식과 얼린 design.json 이 같은 모양이다 (도메인/작성 §3.6 「AI 구조화 설계」)

import type { Technique } from '@platform/kit/types';

export type 항목축 = '정상' | '경계' | '예외';
export type 한도방향 = '상한' | '하한';
export type 거절축 = '경계' | '예외';

/** 커버리지 항목 하나 = 케이스 하나. 번호는 정리가 축별로 다시 매긴다 */
export interface 커버리지항목 {
  번호: string;
  축: 항목축;
  /** 정상 동작 항목만 없을 수 있다. 경계 축은 늘 경계값 분석(0건도) */
  기법?: Technique;
  값: string;
  /** 경계값 분석 · 같은 한도 검사용 — 무엇의 한도인가 */
  한도대상?: string;
  한도방향?: 한도방향;
  /** 숫자 + 단위 한 덩어리(「8자」 · 「2」 · 「5초」) — 코드가 이 수로 시험 값을 맞춘다 */
  한도수?: string;
  /** 동등 분할 · 상태 전이의 예외 항목 — 어긴 조건 하나 */
  어긴조건?: string[];
}

/** 결정 테이블의 열 하나 — 값은 조건마다 하나씩, 조건 목록과 같은 차례다 */
export interface 결정규칙 { 값: string[]; 결과: string }
export interface 상태전이 { 출발: string; 도착: string; 허용: boolean }
export interface 설계거절 { 축: 거절축; 값: string; 이유: string }

export interface 요구설계 {
  번호: string;
  영역?: string;
  항목: 커버리지항목[];
  조건?: string[];
  규칙?: 결정규칙[];
  상태?: string[];
  전이?: 상태전이[];
  거절: 설계거절[];
}

/** 얼린 요구 — 지문은 그 요구 문장의 원장항목.지문과 같은 값이다 */
export interface 얼린요구 extends 요구설계 { 지문: string }
export interface 얼린설계 { 요구: 얼린요구[] }

/** 거절 이유 머리의 정본 — 머리 뒤에 ` — <이유>` 가 붙는다 (도메인/작성 §3.6 「설계 거절 이유」) */
export const 거절머리 = ['오판', '환경 한계', '데이터로 못 닿음', '같은 한도'] as const;

/** 영역 코드 — tcId 의 종류 글자와 겹치면 안 된다 */
export const 영역형태 = /^[A-Z][A-Z0-9]{1,7}$/;
export const 영역금지 = ['UI', 'FN', 'GS', 'TP'] as const;

export const 축글자: Record<항목축, string> = { 정상: 'N', 경계: 'B', 예외: 'E' };
export const 축순서: 항목축[] = ['정상', '경계', '예외'];
