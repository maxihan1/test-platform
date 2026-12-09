// 지도 줄의 본 환경(learned.env) — 에이전트가 그 작성의 값(잡은 폰 · 대상 서버)을 자료 폴더에 남기고, 배운 줄을 올리기 직전에 이번에 적은 줄에 덮어 단다 (도메인/작성 §3.6 「지도 확인 기준」 6)
// AI 가 적지 않는다 — 어느 폰 · 서버에서 본 줄인지를 AI 가 짐작해 적으면 환경에 매인 값을 가를 근거가 또 AI 의 말이 된다
import { join } from 'node:path';

import type { 배운것, 본환경 } from '../apps/admin/src/prd/gameKinds.js';
import { 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';

export const 환경파일 = 'learn-env.json';
// 서버 learned.env 칸 한도와 같다(gameKinds.ts 환경상한) — 넘으면 줄 전체가 400 이라 자른다
const 상한: Readonly<Record<keyof 본환경, number>> = { device: 100, os: 50, server: 50, account: 50 };
// 본 것이 아닌 줄 — 종류 정의 · 다음 세션에게 남기는 쪽지
const 안채울종류: ReadonlySet<string> = new Set(['KIND', 'NOTE']);

/** 빈 칸은 빼고 한도로 자른다. 남는 칸이 없으면 null — 서버가 빈 객체를 안 받는다 */
export function 환경다듬기(v: Partial<Record<keyof 본환경, string | undefined>>): 본환경 | null {
  const 칸 = (Object.keys(상한) as (keyof 본환경)[]).flatMap((k) => {
    const x = v[k]?.trim().slice(0, 상한[k]).trim();
    return x === undefined || x === '' ? [] : [[k, x] as const];
  });
  return 칸.length === 0 ? null : (Object.fromEntries(칸) as 본환경);
}

export function 환경적기(자료: string, v: Partial<Record<keyof 본환경, string | undefined>>): void {
  const 환경 = 환경다듬기(v);
  if (환경 !== null) 새로쓰기(join(자료, 환경파일), JSON.stringify(환경));
}

export function 환경읽기(자료: string): 본환경 | null {
  try {
    const v = JSON.parse(안전히읽기(자료, 환경파일, 4_096) ?? 'null') as Record<string, unknown> | null;
    if (typeof v !== 'object' || v === null) return null;
    const 글 = (x: unknown) => (typeof x === 'string' ? x : undefined);
    return 환경다듬기({ device: 글(v.device), os: 글(v.os), server: 글(v.server), account: 글(v.account) });
  } catch {
    return null;
  }
}

/**
 * 이번 세션이 적은 줄에 이번 환경을 덮어 단다 — 적은 줄은 이번에 본 것이고, AI 가 칸을 옮겨 적었어도 에이전트 값이 이긴다.
 * 서버에 있던 같은 열쇠 줄과 글 · 빌드가 같으면 다시 본 것이 아니라 덧단 다시 적기(기획서 비교하기의 요구 번호 같은)라 그때의 환경을 둔다.
 * 환경을 모르면 그대로 둔다(앞 환경을 지우지 않는다)
 */
export function 환경채우기<T extends { kind: string; key: string; learned?: 배운것 | null }>(줄들: readonly T[], 환경: 본환경 | null, 앞: ReadonlyMap<string, 배운것 | null> = new Map()): T[] {
  if (환경 === null) return [...줄들];
  const 한칸 = (v: string): string => v.replace(/\s+/g, ' ').trim();
  return 줄들.map((x) => {
    if (x.learned === null || x.learned === undefined || 안채울종류.has(x.kind)) return x;
    const 옛 = 앞.get(x.key);
    const 덧단것 = 옛?.env !== undefined && 옛.build === x.learned.build && 한칸(옛.text) === 한칸(x.learned.text);
    return { ...x, learned: { ...x.learned, env: 덧단것 ? 옛.env : 환경 } };
  });
}

