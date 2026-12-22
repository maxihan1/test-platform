// 작성 결과를 받아들이는 기준 · PR 머리 숫자 줄 · result.trials 싣는 손 — 올리기(authoring-upload)가 부른다 (작성 계획 4단계)
// authoring-upload.ts 가 300줄을 넘어 새 로직은 여기에 둔다

import type { 보고손 } from './authoring-io.js';
import { 차수상한, 차수읽기 } from './authoring-rounds.js';
import type { 폰갈래 } from './authoring-run3-env.js';
import { type 돌려보기결과, 돌려보기읽기 } from './authoring-trials.js';

/**
 * 올리기를 막는 기준 — 돈 케이스 가운데 깨짐(예외 · 한도 초과로 끝난 Fail) + 막힘이 비율을 넘거나 건수 이상이면 거절한다.
 * 기획서와 달라 일부러 Fail 인 채 두는 「값 다름」은 세지 않는다.
 * ponytail: CGP #1008 이 Fail 49 · 막힘 25 인 채 올라간 것을 막는 어림값이다. 실제 PR 이 쌓이면 다시 본다. 같은 Fail 이 바퀴마다 안 줄면 일찍 멈추기는 다음 묶음이 맡는다
 */
export const 받아들임기준 = { 비율: 0.2, 건수: 10 } as const;

/** 결과 요약의 「3번 돌려 보기: … EXIT=0」 줄 — 자식이 통과로 적은 것 (tpx-author SKILL 결과 요약 형식) */
const 통과로적음 = /3번 돌려 보기:[^\n]*EXIT=0(?!\d)/;

/** 디바이스 작성이 이번에 쓰거나 수정한 디바이스 케이스의 실행 집계 (authoring-device-runs `디바이스실행셈`) */
export interface 디바이스셈 {
  종류: 폰갈래;
  실행: number;
  /** held 없이 디바이스에서 안 돈 케이스 — 앞 케이스에 막힌 것도 든다 */
  안돈: string[];
  /** `보류 — 실행 못 함(<이유>)` 를 단 케이스 */
  실행못함: string[];
  /** 실행 못 함 held 의 이유(같은 것은 한 번). 0건 거절 글에 실어 디바이스가 비어도 같은 이유인지 사람이 보게 한다 */
  실행못함이유: string[];
  /** 실행 못 함 말고 다른 held 를 단 채 디바이스에서 안 돈 케이스 수. 0건 판정에만 센다 */
  보류안돈: number;
}

const 이름들 = (것들: readonly string[]) => 것들.slice(0, 10).join(' · ') + (것들.length > 10 ? ` 외 ${것들.length - 10}건` : '');

/**
 * 디바이스 작성의 거절 사유 — 디바이스에서 한 건도 실행하지 못했거나, held 없이 안 돈 디바이스 케이스가 남았다. 괜찮으면 null.
 * 결과 요약 · 시도 기록과 상관없이 디바이스 판정으로 본다. BRMO #1332 는 디바이스를 못 잡아 0건 실행인 채 결과 요약에 "안 돌림" 을 적어 업로드됐다(2026-12-18 사용자 승인 · 계획 3번)
 */
function 디바이스거부사유(셈: 디바이스셈): string | null {
  const { 종류, 실행, 안돈, 실행못함, 실행못함이유, 보류안돈 } = 셈;
  const 못돈 = 안돈.length + 실행못함.length + 보류안돈;
  if (실행 === 0 && 못돈 > 0) {
    const 포함 = [...(실행못함.length > 0 ? [`실행 못 함 held ${실행못함.length}건`] : []), ...(보류안돈 > 0 ? [`다른 held ${보류안돈}건`] : [])];
    // 테스트 데이터 준비 실패처럼 디바이스가 비어도 같은 이유면 [이어서 작성]을 눌러도 같은 거절이 되풀이된다. 이유를 보여 사람이 원인부터 수정하게 한다
    const 이유말 = 실행못함이유.length === 0 ? '' : `실행 못 함 이유: ${이름들(실행못함이유)}. 디바이스가 비어도 같은 이유면(테스트 데이터 준비 실패 등) 그 원인을 먼저 수정한 뒤 [이어서 작성]으로 다시 실행한다. `;
    return `디바이스에서 실행한 ${종류} 케이스가 0건이다. 이번 작성이 쓰거나 수정한 ${종류} 케이스 ${못돈}건을 디바이스에서 한 번도 실행하지 못했다${포함.length > 0 ? `(${포함.join(' · ')} 포함)` : ''}. ${이유말}디바이스를 할당한 뒤 \`npm run -s authoring:run -- ${종류} <폴더>\` 로 실행하고 끝낸다. 끝내 할당하지 못하면 결과 요약에 \`안 돌림(디바이스 할당 못 함)\` 을 적고 끝낸다. 업로드는 거절되고 디바이스가 빈 뒤 [이어서 작성]으로 다시 실행한다`;
  }
  if (안돈.length === 0) return null;
  return `held 없이 디바이스에서 실행하지 못한 ${종류} 케이스가 ${안돈.length}건 남았다. 실행하거나, 실행할 수 없으면 보류 등록 명령(npx tsx scripts/authoring-held-add.ts <tcId> '<held 사유>')으로 held 를 단다. 디바이스를 할당하지 못했거나(멀티 디바이스 케이스의 둘째 디바이스 · 둘째 계정도 같다) 테스트 데이터 준비가 실패해 실행 자체를 못 한 케이스는 held("보류 — 실행 못 함(<이유>)")이고, 이 held 는 반영을 막아 사람이 [다음에 작성] · [제외] 중에서 선택한다. 3차 · 최종 확인 뒤에 앞 케이스에 막힌 케이스는 held("보류 — 남은 Fail(<에러 첫 줄>)")다. 대상은 ${이름들(안돈)} 이다`;
}

/**
 * 걸리면 올리지 않고 거절로 닫는 사유, 괜찮으면 null.
 * 이어하기는 앞 실행의 돌려 보기 기록을 물려받는다 — 지운 케이스 · 번호를 바꾼 케이스가 기준을 흔들지 않게 `지금tcId`(트리에 선언된 tcId)로 좁혀 센다.
 * `보류`(세지 않을 held tcId)는 `세지않을보류` 가 정한다. `디바이스` 는 디바이스 작성일 때만 준다(웹 · API · Device VISION 이 없는 작성 · 디바이스 기록을 못 읽음은 없다).
 * `시도` 는 돌려 보기 기록을 못 읽으면 null 이다. 그때는 디바이스 기준만 보고 돌려 보기 기준(작성-원장.md 4 · 5)은 건너뛴다
 */
export function 받아들임거부사유(시도: 돌려보기결과 | null, 자식출력: string, 지금tcId?: ReadonlySet<string>, 보류?: ReadonlySet<string>, 디바이스?: 디바이스셈 | null): string | null {
  const 디바이스말 = 디바이스 ? 디바이스거부사유(디바이스) : null;
  if (디바이스말 !== null || 시도 === null) return 디바이스말;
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
  return `돌려 보기에서 깨지거나 막힌 케이스가 많다 — 돈 케이스 ${돈.length}건 가운데 깨짐 ${깨짐}건 · 막힘 ${나쁜.length - 깨짐}건(기준은 ${Math.round(받아들임기준.비율 * 100)}% 초과 또는 ${받아들임기준.건수}건 이상). 기획서와 달라 Fail 인 값 다름은 세지 않았다. 대상은 ${이름} 이다. 고치고 다시 돌려 본 뒤 끝낸다. 3차를 마쳐 더 돌릴 수 없으면 남은 Fail · Blocked 에 held("보류 — 남은 Fail(…)")를 보류 등록 명령으로 단다 — 3차 뒤 held 는 이 기준에서 세지 않는다`;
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
export const 돌려보기못읽음줄 = (이유: string): string => `⚠️ 돌려 보기 기록을 못 읽어 받아들이는 기준을 안 봤다 — ${이유}`;

const 삼킴형태들 = [/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g, /\.catch\(\s*(?:\(\s*[^)]*\)|\w+)\s*=>\s*(?:\{\s*\}|undefined|null)\s*\)/g];

/** 빈 catch 블록과 `.catch(() => {})` 류 — 오류를 삼키는 자리. 정규식으로 센 어림값이다 */
export function 오류삼킨수(글들: readonly string[]): number {
  return 글들.reduce((합, 글) => 합 + 삼킴형태들.reduce((n, 형태) => n + (글.match(형태)?.length ?? 0), 0), 0);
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

/**
 * DONE 과 중단(업로드 거절 포함) 끝내기 몸에 result.trials 를 싣는다. 못 읽었으면(null) 싣지 않는다.
 * 중단된 작성의 기록은 효과 측정 재료다. FAILED 는 자식을 못 띄웠거나 거두지 못한 종료라 싣지 않는다 (도메인/작성-통로-에이전트 "result.trials")
 */
export function 돌려보기싣는손(손: 보고손, 시도: () => 돌려보기결과 | null): 보고손 {
  return {
    ...손,
    끝내기: (몸) => {
      const 값 = 몸.status === 'DONE' || 몸.status === 'STOPPED' ? 시도() : null;
      // 한 바퀴도 실행하지 않고 중단됐으면 기록이 없다
      if (값 === null || (몸.status === 'STOPPED' && 값.rounds === 0)) return 손.끝내기(몸);
      return 손.끝내기({ ...몸, result: { ...(물건인가(몸.result) ? 몸.result : {}), trials: 값 } });
    },
  };
}

/** 자식 세션이 종료된 뒤의 중단 · 업로드 거절 끝내기에 결과 폴더의 돌려 보기 기록을 싣는다. 못 읽으면 이유는 돌려보기읽기가 로그에 남기고 싣지 않는다 */
export function 기록싣는손(손: 보고손, 자리: { 임시: string; 트리: string }): 보고손 {
  return 돌려보기싣는손(손, () => {
    const 읽은 = 돌려보기읽기(자리.임시, 자리.트리);
    return '이유' in 읽은 ? null : 읽은;
  });
}
