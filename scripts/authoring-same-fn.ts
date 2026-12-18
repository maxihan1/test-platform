// 게임 1 · 2차 실행에서 같은 도우미 · 화면 함수로 서로 다른 프로시저 셋이 Fail 하면, 그 함수를 쓰는 아직 시작 안 한 프로시저는 이번 부름에서 실행하지 않는다 (SPEC 도메인/작성-프로시저.md "실행은 3차까지다" 7)
// 함수는 Fail 한 케이스의 오류 자리(stack 의 tests/ 파일 · 줄)가 든 함수 그래프 단위다(authoring-reach-fn). 횟수는 이번 부름 안에서만 세고 따로 남기지 않는다

import type ts from 'typescript';

import type { 돌린판 } from './authoring-gate3.js';
import type { 오류자리말 } from './authoring-helper-rewrite.js';
import type { 파일글 } from './authoring-quality.js';
import { 단위그래프 } from './authoring-reach-fn.js';
import { 같은오류수, 상태확인 } from './authoring-same-error.js';

type 그래프 = ReturnType<typeof 단위그래프>;

const 줄범위 = (n: ts.Node): [number, number] => {
  const sf = n.getSourceFile();
  return [sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, sf.getLineAndCharacterOfPosition(n.getEnd()).line + 1];
};
const 몇개 = (들: readonly string[]) => `${들.slice(0, 10).join(' · ')}${들.length > 10 ? ` · 외 ${들.length - 10}건` : ''}`;

/** 오류 자리가 든 단위 키. 단위끼리는 노드가 겹치지 않아 그 줄을 품은 첫 단위다. 케이스 본문(.spec.ts)과 폴더 밖 파일은 단위가 없어 null 이다 */
export function 자리단위(그래프: 그래프, 자리: 오류자리말): string | null {
  const 파일 = 자리.파일.replace(/^tests\//, '');
  for (const [키, u] of 그래프.단위들) {
    if (u.파일 === 파일 && u.노드들.some((n) => 줄범위(n)[0] <= 자리.줄 && 자리.줄 <= 줄범위(n)[1])) return 키;
  }
  return null;
}

/**
 * 이번 부름 동안 단위마다 Fail 한 서로 다른 프로시저를 센다. `같은오류수` 가 되면 그 단위를 쓰는 아직 시작 안 한 프로시저를 건너뛴다.
 * 그래프는 처음 셀 때 한 번 만들고 케이스마다 닿는 단위도 그때 다 구한다. 못 만들면 한 번 알리고 이 부름은 건너뛰지 않는다(지금처럼 끝까지 실행한다)
 */
export function 같은함수세기(머리: string, 파일들: () => readonly 파일글[]) {
  let 그래프: 그래프 | null | undefined;
  let 닿음 = new Map<string, ReadonlySet<string>>();
  const Fail = new Map<string, Set<string>>();
  const 미룬 = new Map<string, Set<string>>();
  const 시작한 = new Set<string>();
  const 그래프얻기 = (): 그래프 | null => {
    if (그래프 !== undefined) return 그래프;
    try {
      const 들 = 파일들();
      const g = 단위그래프(들);
      닿음 = new Map(들.filter((f) => f.경로.endsWith('.spec.ts')).map((f) => [f.경로, g.닿음(f.경로)]));
      그래프 = g;
    } catch (e) {
      그래프 = null;
      console.error(`${머리} 케이스가 쓰는 함수를 따라가지 못해 같은 함수 Fail 로 미루지 않는다: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
    }
    return 그래프;
  };
  return {
    /** 끝난 기록의 Fail 케이스마다 오류 자리가 든 단위에 그 프로시저를 센다. 옛 형태 파일은 판 하나가 케이스 하나다 */
    적기(판들: ReadonlyMap<string, readonly Pick<돌린판, '상태들' | '재료' | '케이스들'>[]>): void {
      for (const [파일, 들] of 판들) {
        for (const 판 of 들) {
          const 자리들 = 판.케이스들 === undefined ? (판.상태들.includes('unexpected') ? [판.재료?.자리] : []) : 판.케이스들.filter((k) => k.상태 === '빨강').map((k) => k.재료?.자리);
          for (const 자리 of 자리들) {
            if (자리 === undefined || 자리.파일.endsWith('.spec.ts')) continue;
            const g = 그래프얻기();
            if (g === null) return;
            const 키 = 자리단위(g, 자리);
            if (키 === null) continue;
            const 센 = (Fail.get(키) ?? new Set<string>()).add(파일);
            Fail.set(키, 센);
            if (센.size >= 같은오류수 && !미룬.has(키)) 미룬.set(키, new Set());
          }
        }
      }
    },
    /** 아직 시작 안 한 프로시저가 Fail 셋인 단위를 쓰면 건너뛴다(참). 아니면 시작한 것으로 적는다. 이미 시작한 프로시저는 끝까지 실행한다 */
    건너뛸까(파일: string): boolean {
      const 키 = 시작한.has(파일) ? undefined : [...미룬.keys()].find((k) => 닿음.get(파일)?.has(k) === true);
      if (키 === undefined) {
        시작한.add(파일);
        return false;
      }
      미룬.get(키)!.add(파일);
      return true;
    },
    /** 건너뛴 프로시저가 있으면 함수마다 두 줄과 할 일 한 줄. 없으면 null */
    말(): string | null {
      const 줄들 = [...미룬]
        .filter(([, 들]) => 들.size > 0)
        .flatMap(([키, 들]) => {
          const u = 그래프!.단위들.get(키)!;
          const 센 = [...Fail.get(키)!];
          return [
            `서로 다른 프로시저 ${센.length}건이 같은 함수에서 Fail: ${키.slice(키.indexOf('#') + 1).replace(/~\d+$/, '')} (tests/${u.파일}:${줄범위(u.노드들[0]!)[0]}) · ${몇개(센)}`,
            `이 함수를 쓰는 프로시저 ${들.size}건은 이번에 실행하지 않았다: ${몇개([...들])}`,
          ];
        });
      if (줄들.length === 0) return null;
      return [
        ...줄들,
        `케이스마다 따로 수정하지 않는다. 이 함수부터 보고 한 곳을 수정한 뒤 같은 명령을 부르면 실행하지 않은 프로시저는 다음 차수에 실행한다. 함수가 맞으면 서버 상태를 본다(${상태확인('게임')}). 이 함수를 수정하지 않고 같은 명령을 부르면 이번 차수에 실행한다`,
      ].join('\n');
    },
  };
}
