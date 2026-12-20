// 남은 Fail 수정 요청의 약속 — params.testFix 의 held 종류 형태. 서버 · 에이전트가 같이 읽는다 (작성-케이스 "남은 Fail 수정")
// Issue Bunker 묶음(issues) · 게임 자동 수정(auto)과 같은 칸에 들어 묶음 규칙 · 파일마다 판정 · 자동 반영 조건을 그대로 쓴다

import { z } from 'zod';

/** params.testFix — 남은 Fail 보류로 반영된 케이스들. reason 은 반영 때의 held 사유(보류 — 남은 Fail(<오류 첫 줄>))다. 실행 번호가 없다(작성 중 Fail 이라) */
export const 남은Fail고침틀 = z.object({
  held: z.literal(true),
  cases: z.array(z.object({ tcId: z.string(), env: z.string(), reason: z.string() })).min(1),
  note: z.string(),
});
export type 남은Fail고침 = z.infer<typeof 남은Fail고침틀>;

/** params 가 남은 Fail 수정 요청인가 — 재실행 · 이어서 작성은 원본 params 를 물려받는다 */
export function 남은Fail고침인가(params: unknown): boolean {
  return (params as { testFix?: { held?: unknown } } | null)?.testFix?.held === true;
}

/** [결함 판정]에서 [테스트 수정]으로 판정한 기획서와 다름의 사유 앞부분. held 줄이 없는 케이스라 자식이 이 앞부분으로 가른다 (작성-케이스 "남은 Fail 수정" 5 · tpx-author apply.md §7) */
export const 테스트수정사유 = '기획서와 다름(테스트 수정): ';

/** 작성과 같이 3차까지 수정해 본다. 시간 예산은 Issue Bunker 묶음과 같은 케이스당 6분이다 */
export const 남은Fail차수 = 3;
