// 이어받은 보류 근거 목록 읽기 — 에이전트가 자료 폴더에 둔 held-carried.json 을 빠른 검사가 읽는다. 검사가 무거운 이어받기 모듈을 안 불러오게 따로 둔다 (작성-결정.md "보류 근거 이어받기")
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 자식이 읽는 이어받은 근거 목록(자료 폴더). 빠른 검사는 같은 요구사항의 보류 줄에서만 이 기록을 근거로 받는다 */
export const 넘긴근거이름 = 'held-carried.json';
export const 요구번호 = /[A-Z][A-Z0-9]*-REQ-\d{3}/g;

const 문자열들 = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');

/** 이어받은 근거 목록. 기록 이름 → 그 기록을 근거로 받는 요구사항 번호. 없거나 못 읽으면 빈 것이다(디바이스에서 다시 해 볼 뿐이다) */
export function 넘긴근거들(자료: string): Map<string, Set<string>> {
  const 결과 = new Map<string, Set<string>>();
  let 몸: unknown;
  try {
    몸 = JSON.parse(안전히읽기(자료, 넘긴근거이름, 16_000_000) ?? '[]');
  } catch {
    return 결과;
  }
  if (!Array.isArray(몸)) return 결과;
  for (const x of 몸 as unknown[]) {
    const { 요구, 기록 } = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
    if (!문자열들(요구) || !문자열들(기록)) continue;
    for (const 이름 of 기록) 결과.set(이름, new Set([...(결과.get(이름) ?? []), ...요구]));
  }
  return 결과;
}

/** 보류 줄 출처 칸의 요구사항으로 받는 이어받은 기록 */
export function 이어받은기록(넘긴: ReadonlyMap<string, ReadonlySet<string>>, 출처: string): Set<string> {
  const 요구 = 출처.match(요구번호) ?? [];
  return new Set([...넘긴].filter(([, 받는요구]) => 요구.some((r) => 받는요구.has(r))).map(([이름]) => 이름));
}
