// 이번 작성의 돌려 보기 기록(gate3-*)을 케이스마다 세어 result.trials 로 만든다 — 바퀴 수 · 같은 케이스가 돈 횟수 · 깨짐과 판정 실패(값 다름) 구분 (작성 계획 4단계)
// 재료는 마지막으로 파일을 고친 뒤가 아니라 기록 전체다. 이어하기가 앞 실행 기록을 넘겨 받으므로 이번 작성의 바퀴가 다 든다

import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { 또Fail읽기 } from './authoring-app-differs.js';
import { type 돌린판, 돌린기록들, 판들읽기 } from './authoring-gate3.js';
import { 기록종류 } from './authoring-phone-split.js';
import { 프로시저케이스들 } from './authoring-proc-run.js';
import { type 다시실행결과, 다시실행읽기 } from './authoring-rerun-count.js';

/** 웹 마지막 · 보조 한 판 · 게임 · 앱 폰 기록을 다 본다. 1번 기록(once-)은 3번 판정에 안 섞이듯 여기서도 뺀다 */
const 기록형태 = /^gate3-.*\.json$/;

export type 끝판정 = 'pass' | 'broken' | 'mismatch' | 'blocked' | 'skipped';

/**
 * 케이스 하나의 돌려 보기 결과. `fail` 은 깨짐과 값 다름을 합친 수이고 `mismatch` 는 그 가운데 값 다름(예외 없이 확인 문장만 틀림)이다.
 * `last` 는 가장 늦은 바퀴의 판정이다 — 기록에 적힌 순서가 아니라 시작 시각으로 가른다. 순서 확인 판에서만 돈 케이스는 그 판들 가운데 나쁜 쪽이다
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
  /** 앱 · 게임만. 디바이스 실행을 왜 또 했는지(authoring-rerun-count) */
  reruns?: 다시실행결과;
  /** 수정한 뒤 같은 확인 문장이 또 Fail 해 실행 명령이 사용자에게 묻는 표시에 적은 케이스 수(웹 · API 는 2026-12-20 AHI-F2-08 부터). 0 이면 칸이 없다(authoring-app-differs 또Fail적기) */
  refailAsked?: number;
}

/** kit 이 본문 끝에 던지는 「검증 실패: <문장>」 — 본문이 던진 예외 · 한도 초과와 가르는 표지다 (authoring-gate3 확인빨강과 같은 형태) */
const 값다름형태 = /^(Error: )?검증 실패:/;

/** 나쁜 쪽일수록 크다 — 같은 바퀴에서 기기 · 폰마다 갈리면 나쁜 쪽을 그 바퀴의 판정으로 둔다 */
const 순위: Record<끝판정, number> = { pass: 0, skipped: 1, mismatch: 2, blocked: 3, broken: 4 };

/**
 * `gate3-game-3~폰~2.json` · `gate3-game-3_1~폰~1.json` · `gate3-game-3.1_순서~폰~1.json` · `gate3-final-2-mobile.json` 은 같은 부름이다 —
 * 기기 · 폰 꼬리와 다시 띄운 차례(`.1` · `_1` · `_순서` · `_먼저`)를 떼면 바퀴 하나가 된다. 모니터 회차도 이것으로 센다(authoring-monitor-count)
 */
export const 바퀴이름 = (기록: string): string => 기록.replace(/\.json$/, '').replace(/~.*$/, '').replace(/(?:\.\d+)?(?:_\d+)?(?:_순서)?(?:_먼저)?$/, '').replace(/-mobile$/, '');

const 케이스이름 = (파일: string) => basename(파일).replace(/\.spec\.ts$|\.ts$/, '');

/**
 * 판 하나가 케이스마다 남기는 판정들. 프로시저는 케이스 판정 첨부, 옛 형태 파일은 회차 상태로 센다. 가운데부터 돌 때 건너뛴 케이스는 돈 것이 아니라 안 센다.
 * 프로시저 안 입력이 필요한 케이스는 옛 형태 보류(test.skip)처럼 건너뜀이다 — Pass 로 세면 받아들이는 기준의 돈 케이스 수를 부풀린다 (AFX-F4-01 R5)
 */
function 판정들(파일: string, 판: 돌린판, 케이스목록: readonly string[] | null): [tcId: string, 판정: 끝판정][] {
  const 판끝 = (s: unknown): 끝판정 => (s === 'skipped' ? 'skipped' : s === 'unexpected' ? (판.오류 !== null && 값다름형태.test(판.오류) ? 'mismatch' : 'broken') : 'pass');
  if (판.케이스들 !== undefined || 케이스목록 !== null) {
    const 남긴 = (판.케이스들 ?? []).filter((c) => c.상태 !== '건너뜀').map((c): [string, 끝판정] => [c.tcId, c.보류 === true ? 'skipped' : c.상태 === '초록' ? 'pass' : c.상태 === '막힘' ? 'blocked' : c.오류 !== null && 값다름형태.test(c.오류) ? 'mismatch' : 'broken']);
    // kit 이 판정을 못 남긴 케이스(그 케이스 도중에 죽거나 한도에 걸림)는 그 판의 판정이다 — 돌려 보기 판정(authoring-proc-run 프로시저판정)과 같다 (지난 지적 R5 · AFX-F4-01).
    // 첨부가 하나도 없는 판은 Fail 하지 않아도 그 판의 상태를 케이스마다 쓴다 — 파일 이름 하나로 세던 예전 형태처럼 판이 집계에서 빠지지 않게
    const 판상태 = 판.상태들.includes('unexpected') ? 'unexpected' : 판.상태들.at(-1);
    const 못남긴 = 판상태 === 'unexpected' || 판.케이스들 === undefined ? (케이스목록 ?? []).filter((t) => !(판.케이스들 ?? []).some((c) => c.tcId === t)).map((t): [string, 끝판정] => [t, 판끝(판상태)]) : [];
    return [...남긴, ...못남긴];
  }
  const id = 케이스이름(파일);
  return 판.상태들.map((s) => [id, 판끝(s)]);
}

/** 판들(`파일\0기기` 마다 돈 것)을 케이스마다 센다 — 순수 함수. 목록은 프로시저 파일의 케이스 번호(옛 형태 · 모르면 null) */
export function 시도세기(판들: ReadonlyMap<string, readonly 돌린판[]>, 목록: (파일: string) => readonly string[] | null = () => null): 돌려보기결과 {
  const 바퀴들 = new Set<string>();
  const 줄 = [...판들].flatMap(([열쇠, 목록]) => 목록.map((판) => ({ 파일: 열쇠.split('\0')[0] ?? '', 기기: 열쇠.split('\0')[1] ?? '', 판 })));
  줄.sort((a, b) => (a.판.시작 || 0) - (b.판.시작 || 0));
  const 케이스: Record<string, 케이스시도> = {};
  const 끝바퀴: Record<string, string> = {};
  // 가장 늦은 바퀴에서 자리(기기 · 폰 · 계정)마다 마지막 판정 — 같은 자리에서 다시 돈 판은 늦은 것이 이기고, 자리끼리는 나쁜 쪽이 그 바퀴의 판정이다
  const 끝자리: Record<string, Map<string, 끝판정>> = {};
  const 순서만정함 = new Set<string>();
  // 응답을 늦춘 판이 last 를 정한 케이스. 웹 · API 마지막에서 응답을 안 늦춘 먼저 한 번은 그 last 를 안 바꾼다. 그 1번이 Pass 여도 늦춘 판의 Fail 이 남는다 (작성-통로-에이전트.md result.trials · AHI-F2-05)
  // ponytail: 수정 시각을 안 보고 늦춘 판 뒤의 안 늦춘 마지막 판을 다 넘긴다. 테스트 수정 묶음은 보조 한 판 없이 안 늦춘 1번만 실행해 걸리지 않는다. 묶음이 늦춘 판을 쓰게 되면 수정 시각으로 가른다
  const 늦춘판정함 = new Set<string>();
  for (const { 파일, 기기, 판 } of 줄) {
    const 바퀴 = 바퀴이름(판.기록);
    바퀴들.add(바퀴);
    // 한 판 안의 같은 케이스는 마지막 판정이 그 판의 끝이다
    const 이판끝 = new Map<string, 끝판정>();
    for (const [id, 종류] of 판정들(파일, 판, 목록(파일))) {
      const 셈 = (케이스[id] ??= { runs: 0, pass: 0, fail: 0, blocked: 0, skipped: 0, mismatch: 0, last: 종류 });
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
    // 순서 확인 판(같은 묶음 앞 케이스 탓인지 보려고 혼자 다시 돈 판)은 일반 바퀴가 정한 last 를 안 바꾼다. 그 통과가 앞 실패를 지우지 않는다(판정과 같다 · authoring-phone-split 판정하기).
    // 일반 바퀴에 안 든 케이스는 순서 확인 판들의 판 끝 가운데 나쁜 쪽을 남긴다. pass 로 두면 Fail 줄에 마지막 Pass 로 보인다(LEFT-F1-57)
    if (기록종류(판.기록).순서) {
      for (const [id, 종류] of 이판끝) {
        if (끝바퀴[id] !== undefined) continue;
        const 셈 = 케이스[id]!;
        셈.last = 순서만정함.has(id) && 순위[셈.last] > 순위[종류] ? 셈.last : 종류;
        순서만정함.add(id);
      }
      continue;
    }
    const 자리 = `${기기}${/~.*$/.exec(판.기록.replace(/\.json$/, ''))?.[0] ?? ''}`;
    for (const [id, 종류] of 이판끝) {
      if (판.끝 && !판.느림 && 늦춘판정함.has(id)) continue;
      if (끝바퀴[id] !== 바퀴) [끝바퀴[id], 끝자리[id]] = [바퀴, new Map()];
      끝자리[id]!.set(자리, 종류);
      케이스[id]!.last = [...끝자리[id]!.values()].reduce((a, b) => (순위[b] > 순위[a] ? b : a));
      if (판.느림) 늦춘판정함.add(id);
      else 늦춘판정함.delete(id);
    }
  }
  return { rounds: 바퀴들.size, cases: 케이스 };
}

/** 작업 트리의 프로시저 파일 케이스 목록(옛 형태 · 지운 파일은 null) — 파일마다 한 번 읽는다. 올리기 · 모니터가 같은 손으로 센다 */
export function 케이스목록읽기(트리: string): (파일: string) => string[] | null {
  const 목록들 = new Map<string, string[] | null>();
  return (파일) => {
    if (!목록들.has(파일)) {
      let 글 = '';
      try {
        글 = readFileSync(join(트리, 'tests', 파일), 'utf8');
      } catch {
        // 지운 파일 — 옛 형태처럼 파일 이름으로 센다
      }
      목록들.set(파일, 프로시저케이스들(글));
    }
    return 목록들.get(파일)!;
  };
}

/**
 * 결과 폴더(`AUTHORING_GATE3_DIR`)의 기록을 읽어 센다. 못 읽으면 이유를 돌려준다 — 올리기가 이 읽기로 죽으면 안 되고,
 * 이유는 로그에 남기고 부르는 쪽이 PR 머리에도 싣는다. 트리를 주면 프로시저 파일의 케이스 목록을 읽어 판정을 못 남긴 케이스도 센다
 */
export function 돌려보기읽기(결과폴더: string, 트리?: string): 돌려보기결과 | { 이유: string } {
  try {
    const 읽음 = 판들읽기(돌린기록들(결과폴더, 기록형태), true);
    if (읽음 === null) return { 이유: '실행해 보기 기록을 읽지 못했다' };
    const 다시 = 다시실행읽기(결과폴더);
    const 또 = 또Fail읽기(결과폴더).size;
    return { ...시도세기(읽음.판들, 트리 === undefined ? undefined : 케이스목록읽기(트리)), ...(다시 === null ? {} : { reruns: 다시 }), ...(또 === 0 ? {} : { refailAsked: 또 }) };
  } catch (e) {
    const 이유 = e instanceof Error ? e.message : String(e);
    console.error(`[작성] 돌려 보기 기록을 못 세어 trials 를 싣지 않는다: ${이유}`);
    return { 이유 };
  }
}
