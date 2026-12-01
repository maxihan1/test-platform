// 이번 작성의 돌려 보기 기록(gate3-*)을 케이스마다 세어 result.trials 로 만든다 — 바퀴 수 · 같은 케이스가 돈 횟수 · 깨짐과 판정 실패(값 다름) 구분 (작성 계획 4단계)
// 재료는 마지막으로 파일을 고친 뒤가 아니라 기록 전체다. 이어하기가 앞 실행 기록을 넘겨 받으므로 이번 작성의 바퀴가 다 든다

import { basename } from 'node:path';

import { type 돌린판, 돌린기록들, 판들읽기 } from './authoring-gate3.js';

/** 웹 마지막 · 보조 한 판 · 게임 · 앱 폰 기록을 다 본다. 1번 기록(once-)은 3번 판정에 안 섞이듯 여기서도 뺀다 */
const 기록꼴 = /^gate3-.*\.json$/;

export type 끝판정 = 'pass' | 'broken' | 'mismatch' | 'blocked' | 'skipped';

/**
 * 케이스 하나의 돌려 보기 결과. `fail` 은 깨짐과 값 다름을 합친 수이고 `mismatch` 는 그 가운데 값 다름(예외 없이 확인 문장만 틀림)이다.
 * `last` 는 가장 늦은 바퀴의 판정이다 — 기록에 적힌 순서가 아니라 시작 시각으로 가른다
 */
export interface 케이스시도 {
  runs: number;
  pass: number;
  fail: number;
  blocked: number;
  skipped: number;
  mismatch: number;
  last: 끝판정;
}

export interface 돌려보기결과 {
  rounds: number;
  cases: Record<string, 케이스시도>;
}

/** kit 이 본문 끝에 던지는 「검증 실패: <문장>」 — 본문이 던진 예외 · 한도 초과와 가르는 표지다 (authoring-gate3 확인빨강과 같은 꼴) */
const 값다름꼴 = /^(Error: )?검증 실패:/;

/** 나쁜 쪽일수록 크다 — 같은 바퀴에서 기기 · 폰마다 갈리면 나쁜 쪽을 그 바퀴의 판정으로 둔다 */
const 순위: Record<끝판정, number> = { pass: 0, skipped: 1, mismatch: 2, blocked: 3, broken: 4 };

/** `gate3-game-3~폰~2.json` · `gate3-game-3_1~폰~1.json` · `gate3-final-2-mobile.json` 은 같은 부름이다 — 기기 · 폰 꼬리와 따로 띄운 차례(`_1`)를 떼면 바퀴 하나가 된다 */
const 바퀴이름 = (기록: string) => 기록.replace(/\.json$/, '').replace(/~.*$/, '').replace(/_\d+$/, '').replace(/-mobile$/, '');

const 케이스이름 = (파일: string) => basename(파일).replace(/\.spec\.ts$|\.ts$/, '');

/** 판 하나가 케이스마다 남기는 판정들. 프로시저는 케이스 판정 첨부, 옛 꼴 파일은 회차 상태로 센다. 가운데부터 돌 때 건너뛴 케이스는 돈 것이 아니라 안 센다 */
function 판정들(파일: string, 판: 돌린판): [tcId: string, 판정: 끝판정][] {
  if (판.케이스들 !== undefined) {
    return 판.케이스들.filter((c) => c.상태 !== '건너뜀').map((c) => [c.tcId, c.상태 === '초록' ? 'pass' : c.상태 === '막힘' ? 'blocked' : c.오류 !== null && 값다름꼴.test(c.오류) ? 'mismatch' : 'broken']);
  }
  const id = 케이스이름(파일);
  return 판.상태들.map((s) => [id, s === 'skipped' ? 'skipped' : s === 'unexpected' ? (판.오류 !== null && 값다름꼴.test(판.오류) ? 'mismatch' : 'broken') : 'pass']);
}

/** 판들(`파일\0기기` 마다 돈 것)을 케이스마다 센다 — 순수 함수 */
export function 시도세기(판들: ReadonlyMap<string, readonly 돌린판[]>): 돌려보기결과 {
  const 바퀴들 = new Set<string>();
  const 줄 = [...판들].flatMap(([열쇠, 목록]) => 목록.map((판) => ({ 파일: 열쇠.split('\0')[0] ?? '', 판 })));
  줄.sort((a, b) => (a.판.시작 || 0) - (b.판.시작 || 0));
  const 케이스: Record<string, 케이스시도> = {};
  const 끝바퀴: Record<string, string> = {};
  for (const { 파일, 판 } of 줄) {
    const 바퀴 = 바퀴이름(판.기록);
    바퀴들.add(바퀴);
    // 한 판 안의 같은 케이스는 마지막 판정이 그 판의 끝이다
    const 이판끝 = new Map<string, 끝판정>();
    for (const [id, 종류] of 판정들(파일, 판)) {
      const 셈 = (케이스[id] ??= { runs: 0, pass: 0, fail: 0, blocked: 0, skipped: 0, mismatch: 0, last: 'pass' });
      셈.runs += 1;
      if (종류 === 'pass') 셈.pass += 1;
      else if (종류 === 'skipped') 셈.skipped += 1;
      else if (종류 === 'blocked') 셈.blocked += 1;
      else {
        셈.fail += 1;
        if (종류 === 'mismatch') 셈.mismatch += 1;
      }
      이판끝.set(id, 종류);
    }
    for (const [id, 종류] of 이판끝) {
      const 셈 = 케이스[id]!;
      if (끝바퀴[id] === 바퀴) 셈.last = 순위[종류] > 순위[셈.last] ? 종류 : 셈.last;
      else {
        셈.last = 종류;
        끝바퀴[id] = 바퀴;
      }
    }
  }
  return { rounds: 바퀴들.size, cases: 케이스 };
}

/**
 * 결과 폴더(`AUTHORING_GATE3_DIR`)의 기록을 읽어 센다. 못 읽으면 이유를 돌려준다 — 올리기가 이 읽기로 죽으면 안 되고,
 * 이유는 로그에 남기고 부르는 쪽이 PR 머리에도 싣는다
 */
export function 돌려보기읽기(결과폴더: string): 돌려보기결과 | { 까닭: string } {
  try {
    const 읽음 = 판들읽기(돌린기록들(결과폴더, 기록꼴), true);
    if (읽음 === null) return { 까닭: '실행해 보기 기록을 읽지 못했다' };
    return 시도세기(읽음.판들);
  } catch (e) {
    const 까닭 = e instanceof Error ? e.message : String(e);
    console.error(`[작성] 돌려 보기 기록을 못 세어 trials 를 싣지 않는다: ${까닭}`);
    return { 까닭 };
  }
}
