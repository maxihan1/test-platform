// 테스트 수정 묶음의 빠른 검사 — 공용 파일(tests/<폴더>/ 의 helpers · pages · components 와 packages/kit)을 변경했으면 그 자리에서 막는다 (도메인/BTS §3.12 "테스트 수정 묶음" 5)
// 디바이스 실행 전에 걸려 시간을 쓰지 않는다. packages/kit 은 자식이 bare git 을 못 읽어 에이전트가 자료 폴더에 둔 kit 기준 목록과 비교한다

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 기준과다른것, 바뀐것 } from './authoring-base-list.js';

/** 에이전트가 묶음 작성 자식 환경에만 넣는다(authoring-run) — 묶음 표시와 kit 기준 목록 자리 */
export const 테스트수정환경 = 'AUTHORING_TEST_FIX';
export const 키트목록환경 = 'AUTHORING_KIT_BASE_LIST';

/** 에이전트가 자식을 띄우기 전에 kit 기준 목록(`git ls-tree -r -z <기준> -- packages/kit`)을 자료 폴더에 둔다. 못 두면 undefined — 빠른 검사가 그 사실을 막는 줄로 낸다 */
export function 키트목록쓰기(깃: (인자: string[]) => { ok: boolean; 낸것: string }, 기준: string, 자료: string): string | undefined {
  const r = 깃(['ls-tree', '-r', '-z', 기준, '--', 'packages/kit']);
  if (!r.ok) return undefined;
  const 자리 = join(자료, 'kit-base.z');
  writeFileSync(자리, r.낸것, { mode: 0o644 });
  return 자리;
}

const 공용형태 = /^tests\/[^/]+\/(?:helpers|pages|components)\//;

/** 묶음 작성이 아니면 빈 목록 — 변경된 파일을 못 읽으면 확인하지 못한 것도 막는다(공용 파일을 수정했는지 모른 채 실행하면 확인 범위가 늘어난다) */
export function 공용파일결과(트리: string, env: NodeJS.ProcessEnv): { 이름: string; ok: boolean; 줄들: string[] }[] {
  if (env[테스트수정환경] !== '1') return [];
  const 바뀐 = 바뀐것(트리, env.AUTHORING_BASE_LIST);
  if ('이유' in 바뀐) return [{ 이름: '공용 파일', ok: false, 줄들: [`변경된 파일을 못 읽어 공용 파일 변경을 확인하지 못했다 — ${바뀐.이유}`] }];
  const 키트목록 = env[키트목록환경];
  if (!키트목록) return [{ 이름: '공용 파일', ok: false, 줄들: ['kit 기준 목록이 없어 packages/kit 변경을 확인하지 못했다 — 에이전트 기록을 본다'] }];
  const 공용 = [...바뀐.filter((f) => 공용형태.test(f)), ...기준과다른것(트리, readFileSync(키트목록, 'utf8'), 'packages/kit')];
  return [{ 이름: '공용 파일', ok: 공용.length === 0, 줄들: 공용.map((f) => `${f} — 테스트 수정은 공용 파일을 수정하지 않는다. 기준 버전으로 복원하고 필요한 동작은 그 케이스(프로시저) 파일 안 함수로 만든다`) }];
}
