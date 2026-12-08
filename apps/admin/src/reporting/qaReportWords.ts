// QA 리포트 결과 요약 한 줄의 글 — 문서(qaReportText.ts)와 화면(실행 결과 화면 요약 띠)이 같은 말을 쓰게 한 곳에 둔다 (도메인/리포팅 §3.17 「결과 요약」 · §8.21 「다른 화면의 고리」)
// 화면이 부르므로 타입과 difficultyCurve.ts(그 파일도 타입만 부른다) 말고는 아무것도 불러오지 않는다 — 문서 쪽 모듈(zod 를 부르는 AI 모양 검사)이 화면 묶음에 딸려 오지 않게

import type { 리포트스테이지 } from '../authoring/funQa.js';
import { 곡선요약 } from './difficultyCurve.js';
import type { 안정화출처, 안정화줄, 첫장, 펀QA줄 } from './qaReportSummary.js';

export const 종류이름 = { FN: '기능', UI: 'UI', E2E: 'E2E', COMPAT: '호환성', PERF: '성능', FUNQA: 'fun QA', STAB: '안정화' } as const;
export const 품질특성 = { COMPATIBILITY: '호환성', PERFORMANCE_EFFICIENCY: '성능 효율성', USABILITY: '사용성', RELIABILITY: '신뢰성' } as const;

/**
 * fun QA 리포트의 스테이지 줄을 센다 — 지표 값은 다시 계산하지 않는다. 첫 장 · 대시보드 · 프로젝트 리포트 · 완료 알림이 같은 셈을 쓴다 (도메인/리포팅 §3.17 「fun QA — 묶음 · 결과 요약 · 구획」)
 * 클리어 = 클리어 횟수 1 이상, 실패 = 플레이했지만 클리어 0, 미플레이 = 플레이 0
 */
export function 펀QA셈(stages: readonly (Pick<리포트스테이지, 'plays' | 'cleared'> & Partial<Pick<리포트스테이지, 'key' | 'power'>>)[], items: number): Omit<펀QA줄, 'requestId' | 'finishedAt'> {
  // 시뮬 리포트는 스테이지가 맵 × 인원 칸이고 플레이가 시뮬이라 셈 글 대신 곡선 요약을 쓴다 (2026-12-08 사용자)
  const 곡선 = stages.every((s) => typeof s.key === 'string') ? 곡선요약(stages as (Pick<리포트스테이지, 'key' | 'plays' | 'cleared'> & Pick<리포트스테이지, 'power'>)[]) : null;
  return {
    ...(곡선 === null ? {} : { curve: 곡선 }),
    stages: stages.length,
    cleared: stages.filter((s) => s.cleared > 0).length,
    failed: stages.filter((s) => s.plays > 0 && s.cleared === 0).length,
    unplayed: stages.filter((s) => s.plays === 0).length,
    plays: stages.reduce((a, s) => a + s.plays, 0),
    items,
  };
}

export function 펀QA글(f: 펀QA줄 | null): string {
  if (f === null) return '이번 빌드에 fun QA 없음';
  if (f.curve !== undefined) return f.curve;
  return `스테이지 ${f.stages}개 중 클리어 ${f.cleared} · 실패 ${f.failed} · 미플레이 ${f.unplayed} · 플레이 ${f.plays}회 · 지표 ${f.items}개`;
}
export const 출처이름: Record<안정화출처, string> = {
  WEB_PAGEERROR: '페이지 오류',
  WEB_CONSOLE: '콘솔 오류',
  WEB_NETWORK: '네트워크 오류',
  APP_CRASH: '크래시',
  APP_ANR: 'ANR',
  GAME_EXCEPTION: 'Exception',
  GAME_CRASH: '크래시',
};
export function 안정화글(s: 안정화줄 | null): string {
  if (s === null) return '이 빌드로 실행한 정기 실행 없음';
  return [
    `판정은 통과했지만 오류가 난 케이스 ${s.passErrorCases}건 / 기록이 있는 케이스 ${s.cases}건${s.days > 1 ? ` (${s.days}일 중 마지막 날 기준)` : ''}`,
    s.sources.map((x) => `${출처이름[x.source]} 발생 케이스 ${x.cases}건`).join(' · '),
    `잔여 오류 ${s.residual} · 신규 ${s.newErrors} · 재발 ${s.reopened} · 해결 확인 ${s.confirmed}`,
  ]
    .filter((x) => x !== '')
    .join('\n');
}

/** 결과 요약 한 줄의 결과 칸 — 비기능 구획 머리(qaReportSections.ts)도 같은 글을 다시 싣는다 */
export function 결과글(x: 첫장['results']['functional'][number] | 첫장['results']['nonFunctional'][number]): string {
  if (x.kind === 'FUNQA') return 펀QA글(x.result);
  if (x.result === null) return x.kind === 'STAB' ? 안정화글(null) : '이번 빌드에 실행 없음';
  switch (x.kind) {
    case 'COMPAT':
      return `디바이스 ${x.result.devices}대 · 화면 ${x.result.screens}개 · UI 결함 의심 ${x.result.suspect}곳`;
    case 'PERF':
      return `성능 목표 Pass ${x.result.pass} · 미달 ${x.result.fail} (실행 ${x.result.runs}회)`;
    case 'STAB':
      return 안정화글(x.result);
    default: {
      const v = x.result;
      // Blocked 는 Not tested 안의 수다 — 0 이면(이 칸 전에 굳힌 리포트도) 괄호를 안 적는다 (도메인/리포팅 §3.3 「테스트 프로시저」)
      const 미확정 = v.unconfirmed === 0 ? '' : v.blocked > 0 ? ` · 그중 미확정 ${v.unconfirmed}건` : ` (그중 미확정 ${v.unconfirmed}건)`;
      return `Pass ${v.pass} · Fail ${v.fail} · Not tested ${v.notRun}${v.blocked > 0 ? ` (Blocked ${v.blocked})` : ''}${미확정}`;
    }
  }
}
