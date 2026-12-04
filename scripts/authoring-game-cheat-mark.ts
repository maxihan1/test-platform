// 정보 모으기가 웨이브를 넘긴 판 · 함수 부르기가 함수를 부른 판의 표시 — 그 뒤 같은 판에서 부른 조작 도우미 기록에 치트 표시를, 읽은 값 파일에 진행만 표시를 달아 곳셈이 판으로 안 세게 한다 (도메인/게임 "게임 배우기" "게임 정보 먼저 쌓기" ③)
// 정보 모으기가 끝에 표시를 남기고, 조작 도우미가 기록을 남기기 전에 읽는다. 기록의 장면들에 표시와 다른 장면이 나오면(판을 떠남) 그 기록을 마지막으로 표시를 지운다
import { rmSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';

const 표시상한 = 4_096;

export interface 치트표시글 { 장면: string | null; 때: string; /** 부른 함수 — 같은 판에서 읽은 값 파일의 call 로 옮긴다. 옛 표시에는 없다 */ call?: string[] }

/** 표시를 남긴다 — 웨이브를 넘긴 판 · 함수를 부른 판의 장면과 부른 함수. 못 쓰면 까닭 글 */
export function 치트표시쓰기(자료: string, 장면: string | null, call: readonly string[] = [], 지금 = new Date()): string | null {
  try {
    새로쓰기(join(자료, 게임자리.치트표시), JSON.stringify({ 장면, 때: 지금.toISOString(), call: [...call] } satisfies 치트표시글));
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

function 표시읽기(자료: string): 치트표시글 | null {
  try {
    const x = JSON.parse(안전히읽기(자료, 게임자리.치트표시, 표시상한) ?? 'null') as { 장면?: unknown; 때?: unknown; call?: unknown } | null;
    if (x === null || typeof x !== 'object') return null;
    const call = Array.isArray(x.call) ? x.call.filter((c): c is string => typeof c === 'string') : [];
    return { 장면: typeof x.장면 === 'string' ? x.장면 : null, 때: typeof x.때 === 'string' ? x.때 : '', call };
  } catch {
    return null;
  }
}

/**
 * 조작 도우미 판 기록에 치트 표시를 단다 — 표시가 있으면 이 기록은 웨이브를 넘긴 판의 이어짐이다.
 * 장면이 표시와 다르면(판을 떠났다) 이 기록을 마지막으로 표시를 지운다. 표시의 장면을 못 읽었으면(null) 장면으로는 안 지운다
 */
export function 판에치트달기(자료: string | undefined, r: { 장면들?: string[]; 치트?: true }): void {
  if (자료 === undefined) return;
  const 표시 = 표시읽기(자료);
  if (표시 === null) return;
  r.치트 = true;
  if (표시.장면 !== null && r.장면들?.some((x) => x !== 표시.장면) === true) rmSync(join(자료, 게임자리.치트표시), { force: true });
}

/**
 * 같은 판에서 읽은 값 파일에 달 표시 — 표시가 남아 있으면 함수 부르기 · 웨이브 넘기기 뒤의 판이라 웨이브 넘기기처럼 진행만 표시와 부른 함수를 단다.
 * 데이터 참조 칸은 근거가 되고 살아 있는 칸은 아니며, 보통 판에서 다시 읽으면 덮인다(authoring-game-bundles 값파일쓰기). 표시와 지금 장면이 둘 다 있고 다르면 판을 떠난 것이라 안 단다.
 * 지금 장면을 못 읽었으면 단다. 표시에 장면이 없으면 안 단다 — 그 표시는 장면으로 안 지워져 그 뒤 모든 판의 값 파일이 진행만이 된다(code-review)
 * ponytail: 장면이 하나뿐인 게임은 표시가 안 지워져 함수를 한 번 부르면 그 뒤 값 파일이 다 진행만이다. 잦으면 표시의 때로 끝낸다
 */
export function 진행만덧(자료: string | undefined, 장면?: string | null): { 진행만: true; call: string[] } | undefined {
  if (자료 === undefined) return undefined;
  const 표시 = 표시읽기(자료);
  if (표시 === null || 표시.장면 === null || (typeof 장면 === 'string' && 장면 !== 표시.장면)) return undefined;
  return { 진행만: true, call: 표시.call ?? [] };
}
