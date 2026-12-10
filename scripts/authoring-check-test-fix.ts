// 테스트 수정 묶음의 빠른 검사 — 공용 파일(tests/<폴더>/ 의 helpers · pages · components)을 변경했으면 그 자리에서 막는다 (도메인/BTS §3.12 "테스트 수정 묶음" 5)
// 디바이스 실행 전에 걸려 시간을 쓰지 않는다. packages/kit 변경은 올리기가 이미 막는다(tests · docs/cases 밖은 올리지 않는다 — authoring-chain 푸시거부사유)

import { 바뀐것 } from './authoring-base-list.js';

/** 에이전트가 묶음 작성 자식 환경에만 넣는다(authoring-run) */
export const 테스트수정환경 = 'AUTHORING_TEST_FIX';

const 공용꼴 = /^tests\/[^/]+\/(?:helpers|pages|components)\//;

/** 묶음 작성이 아니면 빈 목록 — 변경된 파일을 못 읽으면 확인하지 못한 것도 막는다(공용 파일을 수정했는지 모른 채 실행하면 확인 범위가 늘어난다) */
export function 공용파일결과(트리: string, env: NodeJS.ProcessEnv): { 이름: string; ok: boolean; 줄들: string[] }[] {
  if (env[테스트수정환경] !== '1') return [];
  const 바뀐 = 바뀐것(트리, env.AUTHORING_BASE_LIST);
  if ('까닭' in 바뀐) return [{ 이름: '공용 파일', ok: false, 줄들: [`변경된 파일을 못 읽어 공용 파일 변경을 확인하지 못했다 — ${바뀐.까닭}`] }];
  const 공용 = 바뀐.filter((f) => 공용꼴.test(f));
  return [{ 이름: '공용 파일', ok: 공용.length === 0, 줄들: 공용.map((f) => `${f} — 테스트 수정은 공용 파일을 수정하지 않는다. 기준 버전으로 복원하고 필요한 동작은 그 케이스(프로시저) 파일 안 함수로 만든다`) }];
}
