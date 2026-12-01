// 얼린 설계 파일(docs/cases/<접두사>.design.json) 읽기 · 쓰기와 `ledger:design -- 얼리기` 명령의 몸통

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 얼린글, 얼린설계읽기 } from './authoring-design-ai.js';
import { type 검사원장항목, 설계검사 } from './authoring-design-ai-check.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';

/** 얼린 파일 경로 — 케이스 표 · 케이스 파일과 같은 서비스 접두사로 쓴다 */
export const 얼린파일경로 = (접두사: string, 루트 = 'docs/cases'): string => join(루트, `${접두사}.design.json`);

/** 파일이 없으면 null(첫 설계). 있는데 못 읽거나 형식이 틀리면 던진다 — 깨진 기준을 없는 것으로 치면 지문 같은 요구의 설계를 AI 가 새로 써 버린다 */
export function 얼린파일읽기(경로: string): 얼린설계 | null {
  if (!existsSync(경로)) return null;
  let 원문: unknown;
  try {
    원문 = JSON.parse(readFileSync(경로, 'utf8'));
  } catch (e) {
    throw new Error(`${경로} 를 읽지 못했다: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
  }
  const { 설계, 오류 } = 얼린설계읽기(원문);
  if (오류.length > 0) throw new Error(`${경로} 형식 오류: ${오류.join(' · ')}`);
  return 설계;
}

/** 같은 설계면 같은 바이트다(얼린글이 키 차례 · 줄바꿈을 정한다) */
export function 얼린파일쓰기(경로: string, 설계: 얼린설계): void {
  mkdirSync(dirname(경로), { recursive: true });
  writeFileSync(경로, 얼린글(설계));
}

interface 원장사본 {
  원장?: { 항목: 검사원장항목[] };
  사람이뺌?: string[];
  다음요청?: string[];
  /** 에이전트가 기준 SHA 의 design.json 을 실어 줄 때 — 없으면 작업 폴더의 파일을 기준으로 읽는다 */
  기준설계?: unknown;
  /** 영역 번호 여부는 사본을 만들 때 칸 재료에 정해 뒀다. 영역 목록이 있거나 기준 설계가 영역을 쓰면 그것도 영역 번호다 */
  칸재료?: { 영역번호?: boolean } | null;
  caseAreas?: unknown[];
}

const JSON읽기 = (경로: string): unknown => {
  try {
    return JSON.parse(readFileSync(경로, 'utf8'));
  } catch (e) {
    throw new Error(`${경로} 를 읽지 못했다: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
  }
};

/**
 * `ledger:design -- 얼리기 <원장 사본> <AI 설계 JSON> <접두사> [--제외 번호,번호]` — 검사하고 오류가 없으면 얼린다.
 * 안 보는 요구(제외 표에 든 것)는 표가 아직 없어 사본의 사람이뺌 · 다음요청과 --제외 로 받는다. 설계를 안 낸 요구는 막지 않고 한 줄로 알린다
 */
export function 얼리기(인자: string[], 루트 = 'docs/cases'): { 코드: number; 줄: string[] } {
  const 제외자리 = 인자.indexOf('--제외');
  const [사본경로, 설계경로, 접두사] = 인자.filter((_, i) => 제외자리 < 0 || (i !== 제외자리 && i !== 제외자리 + 1));
  if (사본경로 === undefined || 설계경로 === undefined || 접두사 === undefined) {
    return { 코드: 2, 줄: ['쓰는 법: npm run ledger:design -- 얼리기 <원장 사본 JSON> <AI 설계 JSON> <접두사> [--제외 번호,번호]'] };
  }
  const 사본 = JSON읽기(사본경로) as 원장사본;
  if (사본.원장 === undefined) return { 코드: 0, 줄: ['원장 없음 — 설계를 얼리지 않는다'] };
  const 경로 = 얼린파일경로(접두사, 루트);
  // 기준설계 키가 null 이면 main 에 설계가 없다 — 작업 폴더의 파일은 같은 실행에서 자기가 얼린 것이라 기준으로 읽으면 다시 못 얼린다(AFX D2).
  // 키가 없을 때(기준 표를 못 읽음)만 작업 폴더의 파일을 읽는다
  // 기준이 main 것이면 작업 폴더의 파일은 같은 실행에서 앞서 얼린 것이다 — AI 가 이번에 안 낸 요구는 그 설계를 그대로 둔다
  const 앞얼림 = 사본.기준설계 === undefined ? null : 얼린파일읽기(경로);
  let 기준: 얼린설계 | null;
  if (사본.기준설계 === undefined) 기준 = 얼린파일읽기(경로);
  else if (사본.기준설계 === null) 기준 = null;
  else {
    const 읽은 = 얼린설계읽기(사본.기준설계);
    if (읽은.오류.length > 0) return { 코드: 1, 줄: 읽은.오류.map((m) => `기준 설계 형식 오류: ${m}`) };
    기준 = 읽은.설계;
  }
  const 제외 = new Set([...(사본.사람이뺌 ?? []), ...(사본.다음요청 ?? []), ...(제외자리 < 0 ? [] : (인자[제외자리 + 1] ?? '').split(',').filter(Boolean))]);
  const 영역번호 = 사본.칸재료?.영역번호 === true || (사본.caseAreas?.length ?? 0) > 0 || (기준?.요구.some((r) => r.영역 !== undefined) ?? false);
  // 설계를 안 낸 요구는 막지 않는다 — 표를 쓰기 전이라 이번에 볼 요구를 아직 모른다. 줄을 쓴 요구의 설계는 관문 0 · 올리기 판정이 "설계가 없다"로 본다(AFX D4)
  const 결과 = 설계검사(JSON읽기(설계경로), { 원장: 사본.원장.항목, 제외번호: 제외, 기준, 영역번호, 안낸것허용: true, 앞얼림, 거절값보기: true });
  if (결과.형식오류.length > 0 || 결과.빠짐.length > 0) {
    return { 코드: 1, 줄: [...결과.형식오류.map((m) => `설계 형식 오류: ${m}`), ...(결과.빠짐.length > 0 ? [`설계 칸 빠짐: ${결과.빠짐.join(' · ')}`] : [])] };
  }
  얼린파일쓰기(경로, 결과.얼림);
  const 항목수 = 결과.얼림.요구.reduce((합, r) => 합 + r.항목.length, 0);
  const 안냄 = 결과.안냄.length === 0 ? [] : [`설계를 안 낸 요구사항 ${String(결과.안냄.length)} — ${결과.안냄.slice(0, 10).join(' · ')}${결과.안냄.length > 10 ? ' …' : ''}. 이번에 표에 줄을 쓰는 요구사항이면 설계를 내어 다시 얼린다`];
  return { 코드: 0, 줄: [`설계 얼림: 요구 ${String(결과.얼림.요구.length)} · 항목 ${String(항목수)}`, ...안냄] };
}
