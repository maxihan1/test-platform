// 작성 결과를 받아들이는 기준 · PR 머리 숫자 줄 · result.trials 싣는 손 — 올리기(authoring-upload)가 부른다 (작성 계획 4단계)
// authoring-upload.ts 가 300줄을 넘어 새 로직은 여기에 둔다

import type { 보고손 } from './authoring-io.js';
import { 차수상한, 차수읽기 } from './authoring-rounds.js';
import type { 돌려보기결과 } from './authoring-trials.js';

/**
 * 올리기를 막는 기준 — 돈 케이스 가운데 깨짐(예외 · 한도 초과로 끝난 빨강) + 막힘이 비율을 넘거나 건수 이상이면 거절한다.
 * 기획서와 달라 일부러 빨간 채 두는 「값 다름」은 세지 않는다.
 * ponytail: CGP #1008 이 빨강 49 · 막힘 25 인 채 올라간 것을 막는 어림값이다. 실제 PR 이 쌓이면 다시 본다. 같은 빨강이 바퀴마다 안 줄면 일찍 멈추기는 다음 묶음 몫이다
 */
export const 받아들임기준 = { 비율: 0.2, 건수: 10 } as const;

/** 결과 요약의 「3번 돌려 보기: … EXIT=0」 줄 — 자식이 통과로 적은 것 (tpx-author SKILL 결과 요약 형식) */
const 통과로적음 = /3번 돌려 보기:[^\n]*EXIT=0(?!\d)/;

/**
 * 걸리면 올리지 않고 거절로 닫는 사유, 괜찮으면 null.
 * 이어하기는 앞 실행의 돌려 보기 기록을 물려받는다 — 지운 케이스 · 번호를 바꾼 케이스가 기준을 흔들지 않게 `지금tcId`(트리에 선언된 tcId)로 좁혀 센다.
 * `보류`(세지 않을 held tcId)는 `세지않을보류` 가 정한다
 */
export function 받아들임거부사유(시도: 돌려보기결과, 자식출력: string, 지금tcId?: ReadonlySet<string>, 보류?: ReadonlySet<string>): string | null {
  const 케이스 = Object.entries(시도.cases).filter(([id]) => (지금tcId === undefined || 지금tcId.has(id)) && !(보류?.has(id) ?? false));
  if (케이스.length === 0) {
    return 통과로적음.test(자식출력)
      ? '돌려 보기에서 실제로 돈 케이스가 0건이다 — 결과 요약에는 3번 돌려 보기 EXIT=0 이라 적었지만 돌려 본 기록에 돈 케이스가 없다. 돌릴 케이스가 잡혔는지 보고 `npm run -s authoring:run -- 마지막 <폴더>` 를 다시 돌려 기록을 남긴 뒤 끝낸다'
      : null;
  }
  const 돈 = 케이스.filter(([, c]) => c.pass + c.fail + c.blocked > 0);
  const 나쁜 = 돈.filter(([, c]) => c.last === 'broken' || c.last === 'blocked');
  if (나쁜.length <= 돈.length * 받아들임기준.비율 && 나쁜.length < 받아들임기준.건수) return null;
  const 깨짐 = 나쁜.filter(([, c]) => c.last === 'broken').length;
  const 이름 = 나쁜.slice(0, 10).map(([id]) => id).join(' · ') + (나쁜.length > 10 ? ` 외 ${나쁜.length - 10}건` : '');
  return `돌려 보기에서 깨지거나 막힌 케이스가 많다 — 돈 케이스 ${돈.length}건 가운데 깨짐 ${깨짐}건 · 막힘 ${나쁜.length - 깨짐}건(기준은 ${Math.round(받아들임기준.비율 * 100)}% 초과 또는 ${받아들임기준.건수}건 이상). 기획서와 달라 빨간 값 다름은 세지 않았다. 대상은 ${이름} 이다. 고치고 다시 돌려 본 뒤 끝낸다. 3차를 마쳐 더 돌릴 수 없으면 남은 Fail · Blocked 에 held("보류 — 남은 Fail(…)")를 단다 — 3차 뒤 held 는 이 기준에서 세지 않는다`;
}

/**
 * 받아들임 기준에서 뺄 held tcId — 3차까지 연 작성만이다. 3차 뒤에는 새 차수를 못 열어 남은 Fail 에 held 만 달 수 있고 마지막 기록이 Fail 로 남는다. 세면 이어 작성이 늘 거절된다(MDA #16383).
 * 3차 전에는 빼지 않는다 — held 만 달면 Fail 을 얼마든지 기준 밖으로 뺄 수 있다(CGP #1008). (작성-프로시저 "실행은 3차까지다" 5 ③ · 작성-원장 "깨짐과 Blocked 가 많음")
 */
// 뺄 — 테스트 수정 묶음이 PR 에서 빼 기준 버전으로 복원한 케이스와 맡지 않았고 이번에 한 번도 Pass 하지 못한 케이스. 차수와 상관없이 세지 않는다 (도메인/BTS §3.12 "테스트 수정 묶음" 6)
export function 세지않을보류(보류tcId: Iterable<string>, 연차수: number, 뺄: ReadonlySet<string> = new Set()): Set<string> | undefined {
  return 연차수 >= 차수상한 ? new Set([...보류tcId, ...뺄]) : 뺄.size > 0 ? new Set(뺄) : undefined;
}

/** 결과 폴더의 차수 기록(게임 · 앱 · 웹 · API)에서 가장 많이 연 차수 */
export const 연차수 = (임시: string): number => Math.max(...['game', 'app', 'web'].map((k) => 차수읽기(임시, `gate3-${k}`).length));

/** `git diff --numstat` 출력에서 케이스(.spec.ts)가 아닌 파일의 늘어난 줄 — 더한 줄 − 뺀 줄 그대로다(줄었으면 음수 · 명세가 그렇게 정했다) */
export function 늘어난도우미줄(낸것: string): number {
  let 늘 = 0;
  for (const 줄 of 낸것.split('\n')) {
    const [더함, 뺌, ...경로] = 줄.split('\t');
    if (경로.length === 0 || 경로.join('\t').endsWith('.spec.ts') || 더함 === '-') continue;
    늘 += Number(더함) - Number(뺌);
  }
  return 늘;
}

/** 돌려 보기 기록을 못 읽어 받아들이는 기준을 못 봤을 때 PR 머리에 싣는 줄 */
export const 돌려보기못읽음줄 = (까닭: string): string => `⚠️ 돌려 보기 기록을 못 읽어 받아들이는 기준을 안 봤다 — ${까닭}`;

const 삼킴꼴들 = [/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g, /\.catch\(\s*(?:\(\s*[^)]*\)|\w+)\s*=>\s*(?:\{\s*\}|undefined|null)\s*\)/g];

/** 빈 catch 블록과 `.catch(() => {})` 류 — 오류를 삼키는 자리. 정규식으로 센 어림값이다 */
export function 오류삼킨수(글들: readonly string[]): number {
  return 글들.reduce((합, 글) => 합 + 삼킴꼴들.reduce((n, 꼴) => n + (글.match(꼴)?.length ?? 0), 0), 0);
}

const 모름 = '알 수 없음';

/** PR 머리 숫자 줄 — 못 센 칸은 「알 수 없음」 */
export function 숫자줄(도우미줄: number | null, 삼킴: number | null, 바퀴: number | null): string {
  return `숫자: 늘어난 도우미 줄 ${도우미줄 ?? 모름} · 오류 삼키기 ${삼킴 ?? 모름} · 돌려 보기 바퀴 ${바퀴 ?? 모름}`;
}

/** 기준 대비 tests/<폴더> 의 줄 수 변화를 읽는 git 인자 */
export const 늘어난줄인자 = (기준: string, 폴더: string): string[] => ['--no-replace-objects', 'diff', '--numstat', '--no-renames', `${기준}...HEAD`, '--', `tests/${폴더}`];

/** 올리기가 쥔 재료로 숫자 줄을 만든다. git 을 못 읽으면 그 칸만 「알 수 없음」이고 올리기는 간다 */
export function 숫자줄만들기(재료: {
  깃: (인자: string[]) => { ok: boolean; 낸것: string };
  기준: string;
  폴더: string;
  /** 이번에 바뀐 파일 전체(저장소 기준 경로) */
  바뀐: readonly string[];
  읽기: (파일: string) => string;
  시도: 돌려보기결과 | null;
}): string {
  const 줄 = 재료.깃(늘어난줄인자(재료.기준, 재료.폴더));
  const 글들 = 재료.바뀐.filter((f) => f.startsWith('tests/') && f.endsWith('.ts')).map(재료.읽기);
  return 숫자줄(줄.ok ? 늘어난도우미줄(줄.낸것) : null, 오류삼킨수(글들), 재료.시도?.rounds ?? null);
}

const 물건인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** DONE 끝내기 몸에 result.trials 를 싣는다. 못 읽었으면(null) 싣지 않는다 */
export function 돌려보기싣는손(손: 보고손, 시도: () => 돌려보기결과 | null): 보고손 {
  return {
    ...손,
    끝내기: (몸) => {
      const 값 = 몸.status === 'DONE' ? 시도() : null;
      if (값 === null) return 손.끝내기(몸);
      return 손.끝내기({ ...몸, result: { ...(물건인가(몸.result) ? 몸.result : {}), trials: 값 } });
    },
  };
}
