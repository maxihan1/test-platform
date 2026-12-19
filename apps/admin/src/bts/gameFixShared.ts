// 게임 실패 자동 수정이 세우는 고침 요청의 약속 — 요청자 · params.testFix · result.testFix.cases 꼴 (도메인/게임 §3.10 「실패 자동 수정」 · GAME-F5-12)
// 바퀴(bts/testFix*.ts) · 표시(testFixView.ts) · 작성 목록(listSummary.ts) · 에이전트 통로가 같이 읽는다 — 서로 가져오기 고리가 생기지 않게 따로 둔다

import { z } from 'zod';

/** 서버가 스스로 세운 요청의 요청자 — 작성 목록 작성자는 「Agent」로 보인다. 자동 반영도 이 이름으로 세운다 */
export const 게임수정요청자 = { 누가: 'agent', 이름: 'Agent' } as const;

/**
 * 10판 확인을 못 채운 작전으로 넣은 게임 미션 — 이름 머리 「작전 미확인 — 」. 질 줄 알고 넣어서 실패를 BTS 에 올리지도 자동 수정이 맡지도 않는다.
 * 이기면 작성이 머리를 뗀다 (도메인/게임 §3.10 「작전 미확인」). 이름은 AI 가 손으로 써서 줄표 종류 · 띄어쓰기가 흔들려도 맞춘다
 */
export const 작전미확인인가 = (이름: string): boolean => /^\s*작전\s*미확인\s*[—–-]/.test(이름);

export const 조작실패들 = ['notFound', 'timeout'] as const;
export type 조작실패 = (typeof 조작실패들)[number];

/** params.testFix — 게임 실패 자동 수정. issueKey 가 없고 auto 가 true 다. cases 는 한 실행의 조작 실패 케이스들 */
export const 게임고침틀 = z.object({
  auto: z.literal(true),
  cases: z.array(z.object({ runId: z.number().int(), tcId: z.string(), env: z.string(), failure: z.enum(조작실패들) })).min(1),
  note: z.string(),
});
export type 게임고침 = z.infer<typeof 게임고침틀>;

/** params 가 게임 실패 자동 수정 요청인가 — 재실행 · 이어서 작성은 원본 params 를 물려받는다 */
export function 게임고침인가(params: unknown): boolean {
  return (params as { testFix?: { auto?: unknown } } | null)?.testFix?.auto === true;
}

/**
 * result.testFix.cases — 게임 고침 자식이 케이스마다 남긴 끝(GAME-F5-13 이 채운다). FIXED 는 PR 에 든 고침,
 * FLAKY 는 그대로 돌려 보니 통과해 안 고침, NOT_FOUND 는 「수정할 곳을 찾지 못했어요」 — note 에 본 것 한 줄.
 * fix 는 Issue Bunker 묶음의 그 케이스 고친 곳 한 줄이다 — 이슈 댓글에 그 이슈 케이스 것만 싣는다 (도메인/BTS §3.12 "테스트 수정 묶음" 7)
 */
export const 게임고침끝들 = ['FIXED', 'FLAKY', 'NOT_FOUND'] as const;
export const 케이스끝틀 = z.array(z.object({ tcId: z.string(), outcome: z.enum(게임고침끝들), note: z.string().max(300).optional(), fix: z.string().max(300).optional() }));
export type 케이스끝 = z.infer<typeof 케이스끝틀>[number];

/** 끝내기 result 에서 케이스마다의 끝 — 칸이 없거나 꼴이 틀리면 null(이전 버전 에이전트 · 모름) */
export function 케이스끝읽기(결과: unknown): 케이스끝[] | null {
  const r = 케이스끝틀.safeParse((결과 as { testFix?: { cases?: unknown } } | null)?.testFix?.cases);
  return r.success ? r.data : null;
}

/** 자동 반영에 걸린 까닭 — bts_test_fix.held 값 넷 (도메인/BTS §3.12 "테스트 수정 바퀴" 3) */
export const 걸린까닭들 = ['EXPECTED_CHANGED', 'VERIFY_FEWER', 'MUTATION_MISSED', 'NOT_MEASURED'] as const;
export type 걸린까닭 = (typeof 걸린까닭들)[number];

/**
 * 묶음 작성이 파일을 PR 에서 뺀 까닭 — 걸린 까닭 넷에 예산 초과 · 요구사항 없음 · 기획서와 함께 따로 수정이 는다. 셋은 DROPPED 에만 쓴다 (도메인/BTS §7 "테스트 수정 묶음").
 * PRD_WAIT 는 Issue Bunker 묶음이 기대 결과가 그대로인 파일을 먼저 반영하려고 뗀 파일이다. 서버가 그 줄을 대기열로 다시 넣는다(testFixDrop.ts 먼저반영대기)
 */
export const 제외까닭들 = [...걸린까닭들, 'BUDGET', 'NO_REQ', 'PRD_WAIT'] as const;
export type 제외까닭 = (typeof 제외까닭들)[number];

/** 까닭을 사람이 읽는 글로 — 이슈 댓글 · 줄 까닭에 쓴다 */
export const 까닭글: Record<제외까닭, string> = {
  EXPECTED_CHANGED: '기대 결과가 변경됐어요',
  VERIFY_FEWER: '확인 문장이 줄었어요',
  MUTATION_MISSED: '일부러 고장 내 보기에서 찾지 못한 고장이 있어요',
  NOT_MEASURED: '자동 반영 조건을 확인하지 못했어요',
  BUDGET: '시간 안에 수정하지 못했어요',
  NO_REQ: '기획서에 그 요구사항이 없어요',
  PRD_WAIT: '기대 결과가 변경돼 다음 정각에 기획서와 함께 따로 수정해요',
};

/** result.testFix.files — 맡은 케이스가 든 파일마다 PR 에 넣었나 · 뺐나. DROPPED 는 까닭이 꼭 차고, IN_PR 의 까닭은 비었거나 EXPECTED_CHANGED 다 */
export const 파일끝틀 = z.array(
  z
    .object({ path: z.string(), tcIds: z.array(z.string()), outcome: z.enum(['IN_PR', 'DROPPED']), why: z.enum(제외까닭들).optional() })
    .refine((f) => (f.outcome === 'DROPPED' ? f.why !== undefined : f.why === undefined || f.why === 'EXPECTED_CHANGED')),
);
export type 파일끝 = z.infer<typeof 파일끝틀>[number];

/** result.testFix.prdChanged — 이 PR 이 수정한 요구사항 번호. 비었으면 테스트만 수정한 PR 이다 */
export const 기획서변경틀 = z.array(z.string());

/** 끝내기 result 의 기획서 변경 번호 — 칸이 없거나 꼴이 틀리면 빈 목록 */
export function 기획서변경읽기(결과: unknown): string[] {
  const r = 기획서변경틀.safeParse((결과 as { testFix?: { prdChanged?: unknown } } | null)?.testFix?.prdChanged);
  return r.success ? r.data : [];
}

/** 한 실행에서 맡는 조작 실패 수 상한 — 넘으면 빌드나 폰이 깨진 것으로 보고 안 세운다(2026-11-20 GAME-F5-12 시작 질문 — RUN 21154 284건에서 5건) */
export const 맡을상한 = 10;

/** 고침 작성이 PR 없이 실패 · 중단으로 끝난 줄의 까닭. 업로드 거절은 중단과 나눠 적는다 (도메인/BTS "자동 수정 표시" · 2026-12-19 AHI-F2-08) */
export function 작성끝글(status: 'FAILED' | 'STOPPED', 중단이유: string | null): string {
  if (status === 'FAILED') return '테스트 수정 작성이 실패했어요';
  return 중단이유 === 'REJECTED' ? '테스트 수정 작성의 업로드가 거절됐어요' : '테스트 수정 작성이 중단됐어요';
}
