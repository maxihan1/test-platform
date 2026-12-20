// 작성 끝내기 result.specDiffers — 기획서와 다른 값이라 Fail 인 채 둔 케이스의 형식 검사 (도메인/작성-결정 "작성 결과의 기획서와 다름 판정")
// DB · 서버 틀을 import 하지 않는다 — 작성 에이전트가 보내기 전에 같은 상한을 가져다 쓴다(scripts/authoring-spec-differs.ts)

import { TCID } from '../catalog/rules.js';
import { 행의고칠것 } from './edit.js';

export interface 기획서다름 {
  tcId: string;
  /** 가장 늦은 판정의 Fail 한 줄(`검증 실패: …`) */
  statement: string;
  /** 그 Fail 순간 화면의 글(앱 · 게임만). 비밀번호와 시험 계정 이름은 가렸다 */
  screen?: string;
}

export const 다름건수상한 = 500;
export const 다름문장상한 = 1000;
export const 다름화면상한 = 1000;

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 에이전트가 보낸 목록을 본다. 틀리면 null — 끝내기가 400 BAD_RESULT detail specDiffers 를 낸다. 같은 tcId 두 줄도 틀린 것이다 */
export function 다름모양검사(v: unknown): 기획서다름[] | null {
  if (!Array.isArray(v) || v.length > 다름건수상한) return null;
  const 본것 = new Set<string>();
  for (const x of v) {
    if (!객체인가(x) || Object.keys(x).some((k) => k !== 'tcId' && k !== 'statement' && k !== 'screen')) return null;
    if (typeof x.tcId !== 'string' || !TCID.test(x.tcId) || 본것.has(x.tcId)) return null;
    if (typeof x.statement !== 'string' || x.statement.trim() === '' || x.statement.length > 다름문장상한) return null;
    if (x.screen !== undefined && (typeof x.screen !== 'string' || x.screen.trim() === '' || x.screen.length > 다름화면상한)) return null;
    본것.add(x.tcId);
  }
  return v as 기획서다름[];
}

/** 끝내기에 specDiffers 가 실려도 되나 — result.cases 와 같은 자리(작성 · 재작성의 DONE, 케이스 고치기 아님)이고 그 애플리케이션 번호다 */
export function 끝내기다름맞나(종류: string, status: string, params: unknown, 다름: unknown, 접두사?: string): boolean {
  if (다름 === undefined) return true;
  if (status !== 'DONE' || (종류 !== 'AUTHOR' && 종류 !== 'RERUN') || 행의고칠것(params) !== null) return false;
  const 목록 = 다름모양검사(다름);
  return 목록 !== null && (접두사 === undefined || 목록.every((x) => x.tcId.startsWith(`${접두사}-`)));
}

/** 저장된 result 에서 다시 읽는다. 싣지 않은 옛 행 · 형식이 틀린 행은 빈 목록 */
export const 행다름 = (result: unknown): 기획서다름[] => (객체인가(result) ? (다름모양검사(result.specDiffers) ?? []) : []);

/** 진행 신호 progress.specDiffers 한 줄. 작성이 진행 중이라 result.cases 가 없어 커버하는 요구사항 번호를 같이 싣는다. 화면 글은 크기 때문에 싣지 않는다 (작성-결정 "기획서와 다름 카드") */
export interface 진행중다름 {
  tcId: string;
  statement: string;
  reqs: string[];
}

export const 다름요구상한 = 50;

/** 진행 신호에 실은 목록을 본다. 틀리면 null — 단계 보고(PATCH stage)가 400 BAD_PROGRESS 를 낸다. 같은 tcId 두 줄도 틀린 것이다 */
export function 진행다름모양검사(v: unknown): 진행중다름[] | null {
  if (!Array.isArray(v) || v.length > 다름건수상한) return null;
  const 본것 = new Set<string>();
  for (const x of v) {
    if (!객체인가(x) || Object.keys(x).some((k) => k !== 'tcId' && k !== 'statement' && k !== 'reqs')) return null;
    if (typeof x.tcId !== 'string' || !TCID.test(x.tcId) || 본것.has(x.tcId)) return null;
    if (typeof x.statement !== 'string' || x.statement.trim() === '' || x.statement.length > 다름문장상한) return null;
    if (!Array.isArray(x.reqs) || x.reqs.length > 다름요구상한 || !x.reqs.every((r) => typeof r === 'string' && r !== '' && r.length <= 80)) return null;
    본것.add(x.tcId);
  }
  return v as 진행중다름[];
}

/** 저장된 progress 에서 다시 읽는다. 싣지 않은 옛 에이전트 · 형식이 틀린 행은 빈 목록 */
export const 진행다름 = (progress: unknown): 진행중다름[] => (객체인가(progress) ? (진행다름모양검사(progress.specDiffers) ?? []) : []);
