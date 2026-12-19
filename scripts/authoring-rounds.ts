// 작성 실행의 차수 — 전체 3차까지만 실행하고, 차수 실행 중에 수정한 파일은 다음 차수로 미룬다 (SPEC 도메인/작성-프로시저.md "실행은 3차까지다" · 2026-12-09 사용자 E1)
// 앱 · 게임 디바이스 실행과 웹 · API 마지막 실행이 같이 쓴다. 차수 기록은 `<기록머리>-차수.jsonl` 이고 이어하기가 넘긴다(authoring-gate3 기록남기며비우기)

import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { type 빨강줄, 다름Fail } from './authoring-proc-rerun.js';

/** 전체 차수 상한. 케이스별 상한(Fail 누적 3번)으로는 수정이 다른 케이스를 망가뜨리는 연쇄가 끝나지 않았다(MDA 23시간 · 50회차) */
export const 차수상한 = 3;

/** 차수 하나 — 시작할 때 대상 파일마다 고친 때를 적어 둔다. 그 뒤 고친 때가 차수 시작 뒤로 바뀐 파일은 그 차수 실행 중에 수정한 것이다 */
export interface 차수 {
  번: number;
  시작: number;
  대상: Record<string, number>;
}

export type 차수판단 =
  /** 가장 늦은 차수에 남은 것이 있어 그 차수를 잇는다. `미룸` 은 그 차수 시작 뒤 수정해 다음 차수로 미룬 파일 */
  | { 상태: '이어'; 번: number; 미룸: string[] }
  | { 상태: '새'; 번: number }
  /** 차수를 더 열지 않는다. 앱 · 게임은 최종 확인으로 가고 웹 · API 는 실행할 것이 없다 */
  | { 상태: '끝'; 번: number };

const 차수파일 = (결과폴더: string, 기록머리: string) => join(결과폴더, `${기록머리}-차수.jsonl`);

export function 차수읽기(결과폴더: string, 기록머리: string): 차수[] {
  const 파일 = 차수파일(결과폴더, 기록머리);
  if (!existsSync(파일)) return [];
  return readFileSync(파일, 'utf8')
    .split('\n')
    .flatMap((l) => {
      try {
        const x = JSON.parse(l) as 차수;
        return typeof x.번 === 'number' && typeof x.시작 === 'number' && typeof x.대상 === 'object' && x.대상 !== null ? [x] : [];
      } catch {
        return [];
      }
    });
}

export function 차수적기(결과폴더: string, 기록머리: string, x: 차수): void {
  appendFileSync(차수파일(결과폴더, 기록머리), `${JSON.stringify(x)}\n`);
}

/**
 * 이번 부름의 차수. `남은(미룰, 번)` 은 미룰 파일을 빼고도 그 차수(`번`)에 실행할 것이 있는지다. 웹 마지막은 차수마다 채울 회수가 달라(1차 1번 · 2차부터 합쳐 3번) 번호로 묻는다(AHI-F2-05).
 * 가장 늦은 차수에 남은 것이 있으면 그 차수를 잇고, 그 차수 시작 뒤 수정한 파일은 미룬다. 수정은 차수가 다 끝난 뒤에 실행된다.
 * 남은 것이 없으면 상한 안에서 새 차수를 연다. `닫음`(앱 · 게임 최종 확인을 시작했다)이면 새 차수를 열지 않는다.
 * 시각이 달라져도 차수 시작 전 시각이면 미루지 않는다. 앱 케이스는 Fail 하면 시각 기준이 함수에서 파일로 돌아가 값만 달라지고(`폰고르기`), 표본이 달라지면 수정하지 않은 기존 케이스가 대상에 든다.
 * 그것을 수정으로 세면 다시 보기가 다음 차수로 밀리고, 남은 것이 그것뿐이면 수정 없이 새 차수를 열어 3차 상한 하나를 쓴다
 */
export function 차수정하기(차수들: readonly 차수[], 대상: Record<string, number>, 남은: (미룰: ReadonlySet<string>, 번: number) => boolean, 닫음 = false): 차수판단 {
  const 지금 = 차수들.at(-1);
  if (지금 !== undefined) {
    const 미룸 = Object.keys(대상).filter((f) => 지금.대상[f] !== 대상[f] && 대상[f]! > 지금.시작);
    if (남은(new Set(미룸), 지금.번)) return { 상태: '이어', 번: 지금.번, 미룸 };
  }
  const 번 = 지금?.번 ?? 0;
  if (!닫음 && 번 < 차수상한 && 남은(new Set(), 번 + 1)) return { 상태: '새', 번: 번 + 1 };
  return { 상태: '끝', 번 };
}

/**
 * 지금 차수를 시작한 뒤 최종 확인을 시작했나 — 그러면 새 차수를 열지 않는다(최종 확인 뒤 수정은 실행하지 않는다).
 * 차수 기록이 없으면 늘 거짓이다. 배포 전 옛 최종 확인 기록만 남은 작성이 이어하기로 와도 1차부터 시작한다(code-review)
 */
export function 최종시작했나(차수들: readonly 차수[], 판들: readonly { 기록: string; 시작: number }[], 끝기록머리: string): boolean {
  const 지금 = 차수들.at(-1);
  return 지금 !== undefined && 판들.some((p) => p.기록.startsWith(끝기록머리) && p.시작 >= 지금.시작);
}

/** 판단대로 이번에 실행할 파일만 — 끝이면 없고, 이으면 미룬 파일을 뺀다 */
export function 차수거르기<T>(판단: 차수판단, 것들: readonly T[], 파일: (x: T) => string): T[] {
  if (판단.상태 === '끝') return [];
  if (판단.상태 === '새') return [...것들];
  const 미룸 = new Set(판단.미룸);
  return 것들.filter((x) => !미룸.has(파일(x)));
}

/** 부를 때마다 찍는 차수 한 줄. 새 차수면 기록도 남긴다 */
export function 차수알림(머리: string, 판단: 차수판단, 최종확인있음: boolean): string | null {
  if (판단.상태 === '새') return `${머리} ${판단.번}/${차수상한}차 시작 — 이 차수가 다 끝날 때까지 수정한 파일은 다음 차수에 실행한다. Fail 은 차수가 끝난 뒤 모아서 수정한다`;
  if (판단.상태 === '이어') return 판단.미룸.length === 0 ? null : `${머리} ${판단.번}/${차수상한}차 실행 중에 수정한 파일 ${판단.미룸.length}개는 이 차수에서 실행하지 않는다${판단.번 < 차수상한 ? ' — 다음 차수에 실행한다' : ' — 3차가 마지막이라 실행하지 않는다'}: ${판단.미룸.slice(0, 10).join(' · ')}${판단.미룸.length > 10 ? ` · 외 ${판단.미룸.length - 10}개` : ''}`;
  if (판단.번 >= 차수상한) return `${머리} ${차수상한}차까지 실행했다 — 더 수정해 실행하지 않는다${최종확인있음 ? '. 최종 확인만 남았다' : ''}`;
  return null;
}

/** 반복 횟수 줄 앞에 붙이는 차수 표시. 차수가 없으면 null */
export const 차수표시 = (차수들: readonly 차수[], 최종확인중: boolean): string | null => (최종확인중 ? '최종 확인' : 차수들.length === 0 ? null : `${차수들.at(-1)!.번}/${차수상한}차`);

/**
 * 앞 차수에서 Pass 였는데 이번 실행에서 Fail 인 케이스 — 그 사이 수정이 다른 케이스를 망가뜨린 것이다.
 * 같은 케이스의 `차수시작` 전 마지막 판정이 Pass 이고 `실행` 판정이 Fail 이면 든다. 기획서와 다름 표시 케이스의 확인 문장 Fail 은 뺀다.
 * 응답을 안 늦추고 다시 본 1번(`다시: '안늦춤'`)은 그 차수 판정이 아니라 앞 판정으로 보지 않는다.
 * `바뀐것만` 이면(웹 · API) 그 사이 케이스나 쓰는 파일이 변경된 것만 든다. 웹 2차는 1차 Pass 파일도 변경 없이 남은 회수를 실행해, 변경 없이 Fail 한 것은 가끔만 Fail 하는 케이스이지 수정 탓이 아니다(code-review)
 */
export function 회귀들(줄들: readonly 빨강줄[], 차수시작: number, 실행: number, 다름: ReadonlySet<string>, 바뀐것만 = false): 빨강줄[] {
  const 열쇠 = (x: 빨강줄) => `${x.파일}\0${x.tcId ?? ''}`;
  const 앞 = new Map(줄들.filter((x) => (x.실행 ?? x.수정) < 차수시작 && x.다시 !== '안늦춤').map((x) => [열쇠(x), x]));
  const 이번 = new Map(줄들.filter((x) => x.실행 === 실행).map((x) => [열쇠(x), x]));
  return [...이번.values()].filter((x) => {
    const 그전 = 앞.get(열쇠(x));
    return x.오류 !== null && !다름Fail(x, 다름) && 그전?.오류 === null && (!바뀐것만 || 그전.수정 !== x.수정);
  });
}

/** 회귀 안내. 연쇄를 한 단계에서 끊는다 — 수정을 복원하고 원래 고치려던 케이스는 남은 Fail 로 둔다 (2026-12-09 시작 질문) */
export function 회귀말(회귀: readonly 빨강줄[]): string | null {
  if (회귀.length === 0) return null;
  return [
    `앞 차수에서 Pass 였는데 이번에 Fail 인 케이스 ${회귀.length}건. 그 사이 수정(같은 프로시저 파일 · 쓰는 도우미)이 원인이면 그 수정을 앞 차수 내용으로 복원하고, 원래 고치려던 케이스는 held: '보류 — 남은 Fail(<마지막 오류 줄>)' 을 보류 등록 명령으로 단다. 다른 케이스를 망가뜨리는 수정은 다시 시도하지 않는다`,
    ...회귀.slice(0, 20).map((x) => `- ${x.파일}${x.tcId === null ? '' : ` ${x.tcId}`}: ${x.오류}`),
  ].join('\n');
}
