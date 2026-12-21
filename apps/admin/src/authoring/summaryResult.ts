// 작성 목록 줄 summary 의 결과 숫자. 그 실행의 result · 보류 입력 · 사슬 시간 합으로 계산하고 DB 는 읽지 않는다 (도메인/작성-통로-결정 "목록 줄 summary")

import { 보류묶음 } from '../catalog/heldGroup.js';
import { 행케이스 } from './cases.js';
import { 행커버리지 } from './coverage.js';
import { 보류들, type 보류입력 } from './held.js';
import { 행다름 } from './specDiffers.js';

export interface 요약결과 {
  casesMade: number | null;
  casesFixed: number | null;
  reqsCovered: number | null;
  reqsTotal: number | null;
  held: number | null;
  stoppedAt: string | null;
  // 이어하기 · 다시 작성으로 이어서 한 시간이 다 보이게 사슬의 작성 실행 시간을 더한다. 최신 실행 하나만 재면 BRMO 946분이 26분으로 보였다 (2026-12-19 AHI-F2-08)
  tookSec: number | null;
  runs: number;
  // 승인 카드 막대. 작성 중 마지막 판정이라 DONE 이고 만든 케이스가 있을 때만 집계한다
  pass: number | null;
  fail: number | null;
  specDiffers: number | null;
  // 작성 중 마지막 판정이 Blocked · 건너뜀이거나 실행 기록이 없는 케이스. Fail 이 아니라 Not tested 다 (공통/2 §4 · 2026-12-20 AHI-F2-08)
  notTested: number | null;
  heldFail: number | null;
  // 준비 불가 보류. [남은 Fail 수정]이 맡지 않아 heldFail 과 따로 센다 (2026-12-20 사용자)
  heldNoAuto: number | null;
  heldOut: number | null;
  reqsPassed: number | null;
  reqsMissing: number | null;
}

export interface 결과재료 {
  status: string | null;
  stage: string | null;
  result: unknown;
  started_at: Date | null;
  held_input: 보류입력 | null;
  took_sec: number | null;
  runs: number;
}

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const 끝판정 = (v: unknown): unknown => (객체인가(v) ? v.last : undefined);

function 판정숫자(x: 결과재료, 테스트수정: boolean): Pick<요약결과, 'pass' | 'fail' | 'specDiffers' | 'notTested' | 'heldFail' | 'heldNoAuto' | 'heldOut' | 'reqsPassed'> {
  const 케이스 = x.status === 'DONE' ? 행케이스(x.result) : null;
  // 테스트 수정은 이미 케이스 목록에 있는 케이스를 수정한다. 승인 카드의 "승인하면 N건이 케이스 목록에 들어갑니다" 예상이 맞지 않아 이전 질문 그대로 둔다 (도메인/작성-통로-결정 "목록 줄 summary")
  if (테스트수정 || 케이스 === null || 케이스.length === 0) return { pass: null, fail: null, specDiffers: null, notTested: null, heldFail: null, heldNoAuto: null, heldOut: null, reqsPassed: null };
  // 한 케이스가 두 곳에 세어지면 막대 합이 케이스 수를 넘는다. 보류는 반영 때 따로 다루고, 기획서와 다름은 작성 중 Pass 여도 다음 정식 실행에서 Fail 이라 그 차례로 한 곳에만 둔다
  const 보류 = 보류들(x.result);
  const 보류번호 = new Set(보류.map((h) => h.tcId));
  const 다름 = new Set(행다름(x.result).map((d) => d.tcId));
  const 남김 = 케이스.filter((c) => !보류번호.has(c.tcId));
  const 기록 = 객체인가(x.result) && 객체인가(x.result.trials) ? x.result.trials.cases : undefined;
  // trials 키에는 프로시저 안 다른 케이스도 있어 result.cases 밖은 세지 않는다 (MDA 16416 은 키가 케이스보다 많았다)
  const 통과 = 객체인가(기록) ? 남김.filter((c) => !다름.has(c.tcId) && 끝판정(기록[c.tcId]) === 'pass') : null;
  // Fail 은 마지막 판정이 broken · mismatch 인 것뿐이다. Blocked · 건너뜀 · 실행 기록 없음은 실행하지 않은 것이라 따로 센다 (확인 필요 카드 케이스 줄과 같다 · decisionCases.ts 작성케이스들)
  const 결과없음 = 객체인가(기록)
    ? 남김.filter((c) => {
        const 끝 = 끝판정(기록[c.tcId]);
        return !다름.has(c.tcId) && 끝 !== 'pass' && 끝 !== 'broken' && 끝 !== 'mismatch';
      })
    : null;
  return {
    pass: 통과?.length ?? null,
    fail: 통과 === null || 결과없음 === null ? null : 남김.length - 통과.length - 결과없음.length,
    specDiffers: 남김.filter((c) => 다름.has(c.tcId)).length,
    notTested: 결과없음?.length ?? null,
    heldFail: 보류.filter((h) => 보류묶음(h.reason) === 'AI' && x.held_input?.[h.tcId]?.removed !== true).length,
    heldNoAuto: 보류.filter((h) => 보류묶음(h.reason) === 'NOAUTO' && x.held_input?.[h.tcId]?.removed !== true).length,
    heldOut: 보류.filter((h) => x.held_input?.[h.tcId]?.removed === true).length,
    reqsPassed: 통과 === null ? null : new Set(통과.flatMap((c) => c.reqs)).size,
  };
}

/** 실행 중이면 null. 케이스 수정은 만든 수 대신 완료했을 때 수정할 케이스 수를 센다 */
export function 결과(x: 결과재료, 고치기: boolean, 고칠것: unknown[] | null, 테스트수정 = false): 요약결과 | null {
  if (x.status !== 'DONE' && x.status !== 'FAILED' && x.status !== 'STOPPED') return null;
  const 케이스 = 행케이스(x.result);
  const 셈 = 행커버리지(x.result);
  const 집계 = 셈 === null || 'none' in 셈 ? null : 셈;
  return {
    casesMade: 고치기 ? null : (케이스?.filter((c) => c.change === 'NEW').length ?? null),
    casesFixed: 고치기 ? (x.status === 'DONE' ? (고칠것?.length ?? 0) : null) : (케이스?.filter((c) => c.change === 'CHANGED').length ?? null),
    reqsCovered: 집계?.cased ?? null,
    reqsTotal: 집계?.total ?? null,
    held: x.status === 'DONE' ? 보류들(x.result).length : null,
    // 단계 글이 없으면 집힌 뒤는 첫 칸 "준비", 집히기 전은 빈 글이다. 화면이 빈 글을 "시작 전에 멈춤" 으로 옮긴다
    stoppedAt: x.status === 'DONE' ? null : (x.stage ?? (x.started_at === null ? '' : '준비')),
    tookSec: x.took_sec,
    runs: x.runs,
    ...판정숫자(x, 테스트수정),
    reqsMissing: 집계?.missing.length ?? null,
  };
}
