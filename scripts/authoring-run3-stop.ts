// 폰 돌려 보기가 도중에 다시 안 돌 케이스를 가르는 몫 — 같은 빨강 멈춤 · 기획서와 다름 표시 · 같은 첫 오류 중단 (authoring-run3-game 이 300줄을 넘어 몸통을 여기로 뗐다)

import { 다름말, 다름읽기, 다름케이스들 } from './authoring-app-differs.js';
import type { 돌린판 } from './authoring-gate3.js';
import { type 멈춘케이스, 멈춘이름, 멈춘것들, 멈춘파일들, 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 같은오류말, 같은첫오류 } from './authoring-same-error.js';

type 빨강줄 = readonly (readonly [이름: string, 판정: { 상태: string; 오류?: string | null }])[];

/**
 * 같은 빨강 · 3번 수정 상한으로 멈춘 케이스와 도중에 다시 안 돌릴 파일 (작성 §3.6 "돌려 보기" "같은 빨강이 고쳐도 안 줄면" · 그 아래 3번 수정 상한).
 * 앱은 AI 가 "기획서와 다름" 으로 표시한 케이스(spec-differs.txt)도 같은 길로 뺀다 — 앱이 기획서와 달라 Fail 인 케이스는 수정할 일이 없다
 */
export function 멈춘읽기(결과폴더: string, 기록머리: string, 앱인가: boolean, 대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 목록: (파일: string) => string[] | null, 보류: (파일: string) => ReadonlySet<string>): { 멈춘: 멈춘케이스[]; 다름: 멈춘케이스[]; 멈춤: Set<string> } {
  const 멈춘 = 멈춘것들(빨강줄읽기(결과폴더, 기록머리), 대상, 보류);
  const 다름 = 앱인가 ? 다름케이스들(다름읽기(결과폴더), 대상, 목록, 보류, 판들) : [];
  return { 멈춘, 다름, 멈춤: 멈춘파일들([...멈춘, ...다름], 판들, 목록, 보류) };
}

/** 이번 부름에서 표시된 케이스가 있으면 한 줄 알린다 */
export function 다름알림(머리: string, 다름: readonly 멈춘케이스[], 결과폴더: string): void {
  if (다름.length > 0) console.log(`${머리} ${다름말(다름.length, 결과폴더)}`);
}

/** 가운데부터 다시 돌 때 시작 케이스를 고르는 데서 뺄 케이스 — 표시한 것은 이미 가른 빨강이다 */
export const 다름번호들 = (다름: readonly 멈춘케이스[], 파일: string): string[] => 다름.filter((m) => m.파일 === 파일 && m.tcId !== null).map((m) => m.tcId!);

/**
 * 실패로 세는 빨강 — 표시된 케이스라도 첫 오류가 "검증 실패:"(값이 기획서와 다름)가 아니면 센다.
 * 시간 초과 · 크래시는 기획서와 다른 값이 아니라 케이스나 앱이 깨진 것이라 표시로 가리면 안 된다
 */
export function 실패빨강(빨강: 빨강줄, 다름: readonly 멈춘케이스[]): 빨강줄 {
  const 표시 = new Set(다름.map(멈춘이름));
  return 빨강.filter(([이름, p]) => !(표시.has(이름) && (p.오류 ?? '').startsWith('검증 실패:')));
}

/**
 * 서로 다른 파일 셋 이상이 같은 첫 오류로 빨가면 안내를 찍고 true — 부른 쪽이 다른 출력을 다 찍은 뒤 1 로 끝낸다.
 * 이미 가른 빨강(같은 빨강 · 3번 수정 상한으로 멈춘 것 · 기획서와 다름 표시 · 멈춘 파일)은 세지 않는다
 */
export function 같은오류안내(빨강: 빨강줄, 멈춘: readonly 멈춘케이스[], 다름: readonly 멈춘케이스[], 멈춤: ReadonlySet<string>, 갈래: '앱' | '게임'): boolean {
  const 가른것 = new Set([...멈춘, ...다름].map(멈춘이름));
  const 묶음 = 같은첫오류(빨강.filter(([이름]) => !가른것.has(이름) && !멈춤.has(이름.split(' ')[0]!)).map(([이름, p]) => [이름, p.상태 === '빨강' ? (p.오류 ?? null) : null]));
  if (묶음 !== null) console.log(같은오류말(묶음, 갈래));
  return 묶음 !== null;
}
