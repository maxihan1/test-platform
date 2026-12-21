// 디바이스 작성의 실행 집계 — 끝 검사 줄과 받아들임 기준(디바이스 실행 0건 · held 없이 안 돈 케이스)이 같은 판정으로 센다 (작성-원장.md "디바이스에서 실행하지 못한 케이스")
// 시도 기록(trials)은 막힌 케이스도 실행으로 센다. 디바이스 판정은 막힘을 안 돈 쪽에 둔다 — PR 헤더 줄과 거절 글이 다른 수를 말하지 않게 디바이스 판정 하나로 센다

import type { 디바이스셈 } from './authoring-accept.js';
import { type 앱화면, 게임통로못부름 } from './authoring-app-screen.js';
import { 보류글들 } from './authoring-held-apply.js';
import { 실행못함머리 } from './authoring-held-kinds.js';
import { 폰고르기 } from './authoring-phone-pick.js';
import { 옛판으로 } from './authoring-phone-split.js';
import { type 판정줄, 케이스세기 } from './authoring-proc-run.js';
import { type 폰갈래, 윈도우값들, 폰판정들 } from './authoring-run3-env.js';
import { 보류번호들, 파일글, 폰기록 } from './authoring-run3-phone-base.js';

/** 디바이스를 쓰는 작성 — 서버가 탐색을 줬거나 게임 화면 통로를 못 불렀다. Device VISION 이 없다는 이유만 오면 아니다(그때는 지금처럼 경고만 하고 받는다) */
export const 디바이스작성인가 = (앱: 앱화면 | undefined): boolean => 앱?.탐색 !== undefined || (앱?.게임 === true && '못읽음' in 앱 && 앱.못읽음 === 게임통로못부름);

/**
 * 이번 작성이 닿은 디바이스 케이스와 그 판정 — 끝 검사(`폰끝검사`)와 받아들임 기준이 같이 쓴다.
 * `기준목록` 은 돌려 보기 명령이 받은 것(AUTHORING_BASE_LIST)과 같아야 표본이 같다. 받아들임 기준은 이번에 쓰거나 수정한 케이스만 세서 없어도 된다.
 * 이전 내용으로 복원한 파일은 그 내용일 때 실행한 기록으로 판정한다. 돌려주는 대상은 고친 때 그대로라 최종 확인 · 제외 줄은 지금처럼 센다
 */
export function 닿은판정(결과폴더: string, 트리: string, 폴더: string, 바뀐: readonly string[], 갈래: 폰갈래, 기준목록?: string) {
  const 기록 = 폰기록(결과폴더, 갈래);
  const 고른 = 폰고르기(트리, 폴더, 바뀐, 기록.판들, 결과폴더, 갈래 === '게임', 기준목록);
  const 셈 = 케이스세기((f) => 파일글(트리, f));
  const 그때 = 옛판으로(고른.대상, 기록.판들, 고른.옛);
  const 줄들 = 폰판정들(그때.대상, 그때.판들, [], [1], (f) => 윈도우값들(파일글(트리, f)), 셈.목록, (f) => 보류번호들(트리, f));
  return { 기록, ...고른, 셈, 줄들 };
}

const 실행한상태 = new Set<string>(['초록', '빨강', '폰차이', '계정차이', '다시']);

/**
 * 케이스마다 실행함 · held 없이 안 돎 · 실행 못 함 held 로 나눈다. 프로시저는 케이스마다 `<파일> <케이스 번호>` 로 센다(`케이스줄들` 과 같다).
 * 실행 기록이 있는 프로시저 안 held 케이스는 늘 Pass 로 보여 held 글로 먼저 가른다. 실행 못 함 held 는 기록과 상관없이 안 돈 쪽에 남긴다 — held 만 달아 0건 거절을 피하지 못하게.
 * 그 밖 held(판정 불가 · 준비 불가 · 남은 Fail · 끊김 등)는 실행했으면 실행으로 세고, 안 했으면 held 를 단 채 안 돈 수(보류안돈)로 센다. 이 수는 0건 판정에만 쓴다. 어느 held 를 달아도 0건 거절을 피하지 못하게
 */
export function 디바이스나누기(갈래: 폰갈래, 줄들: readonly 판정줄[], 보류: (파일: string) => ReadonlyMap<string | null, string>): 디바이스셈 {
  const 셈: 디바이스셈 = { 갈래, 실행: 0, 안돈: [], 실행못함: [], 실행못함이유: [], 보류안돈: 0 };
  for (const [파일, 판정, 케이스들] of 줄들) {
    const 글들 = 보류(파일);
    const 것들 = 케이스들 === undefined ? [[파일, 판정.상태, [...글들.values()][0]] as const] : 케이스들.map(([t, p]) => [`${파일} ${t}`, p.상태, 글들.get(t)] as const);
    for (const [이름, 상태, held] of 것들) {
      if (held?.trim().startsWith(실행못함머리) === true) {
        셈.실행못함.push(이름);
        const 이유 = held.trim().slice(실행못함머리.length).replace(/\)$/, '');
        if (!셈.실행못함이유.includes(이유)) 셈.실행못함이유.push(이유);
      } else if (실행한상태.has(상태)) 셈.실행 += 1;
      else if (held === undefined) 셈.안돈.push(이름);
      else 셈.보류안돈 += 1;
    }
  }
  return 셈;
}

/**
 * 받아들임 기준의 디바이스 셈 — 이번에 쓰거나 수정한 디바이스 케이스만 센다. 바뀐 도우미로만 닿은 기존 케이스 표본은 끝 검사 경고만 한다(멀쩡한 기존 케이스에 held 를 달아 반영을 막게 하지 않는다).
 * 기록을 못 읽으면 null 이고 이 기준을 건너뛴다(돌려 보기 기록을 못 읽을 때와 같다). 같은 계산을 하는 끝 검사가 그 이유를 PR 헤더에 싣는다
 */
export function 디바이스실행셈(결과폴더: string, 트리: string, 폴더: string, 바뀐: readonly string[], 갈래: 폰갈래): 디바이스셈 | null {
  try {
    const 쓴것 = new Set(바뀐.filter((p) => p.startsWith('tests/')).map((p) => p.slice('tests/'.length)));
    const 줄들 = 닿은판정(결과폴더, 트리, 폴더, 바뀐, 갈래).줄들.filter(([f]) => 쓴것.has(f));
    return 디바이스나누기(갈래, 줄들, (f) => 보류글들(파일글(트리, f)));
  } catch (e) {
    console.error(`[받아들임] ${갈래} 디바이스 실행을 세지 못해 디바이스 기준을 건너뛴다: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
    return null;
  }
}
