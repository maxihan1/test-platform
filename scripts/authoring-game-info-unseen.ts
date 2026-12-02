// 웨이브 넘기기를 다시 열 이유. 그 장면 출현기 값 파일이 가리키는 빌드 데이터에서 참조를 따라가 나오는 프리팹 가운데 아직 값 파일이 없는 것 (도메인/게임 §3.10 "게임 정보 먼저 쌓기" ③)
// 16133 은 풀 세기 결함(#1160 전)으로 끝 웨이브까지 넘기고도 풀에서 나온 적 · 보스를 못 셌다. 맵마다 한 번이라 다시 넘길 길이 없었다(2026-12-02 감시 세션 이슈 5)
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { 종류 } from './authoring-game-bundles.js';
import { 참조글 } from './authoring-learn-check.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export interface 펼친파일 { 종류: string; 장면: string | null; 칸: Record<string, unknown> }

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
/** 값 파일 종류 · 프리팹 이름을 같은 형태로. 장면 꼬리(@장면) · 경로 · (Clone) · 순번((1) · [0])을 뗀다 */
const 맞춤 = (이름: string): string => 종류(이름.replace(/@[^@/]*$/, '')).replace(/\[\d+\]$/, '').trim();

/** 같은 이름 애셋은 꺼낼 때 "이름#<path_id>" 가 된다. 참조에 m_PathID 가 있으면 그 열쇠부터 본다 */
function 빌드값(빌드: Record<string, unknown>, 타입: string, 이름: string, 번호?: unknown): unknown {
  const 표 = 객체(빌드[타입]);
  if (Object.hasOwn(표, 이름)) return 표[이름];
  if (typeof 번호 === 'number' && Object.hasOwn(표, `${이름}#${번호}`)) return 표[`${이름}#${번호}`];
  const 열쇠 = Object.keys(표).find((k) => k.startsWith(`${이름}#`));
  return 열쇠 === undefined ? undefined : 표[열쇠];
}

/**
 * 출현기(넘기기가 부르는 오브젝트 종류)의 그 장면 값 파일 참조 칸에서 시작해 빌드 데이터의 `{ 이름: "<타입>/<인스턴스>" }` 참조를 따라간다.
 * GameObject 참조는 프리팹이다. 프리팹 가운데 어느 값 파일 종류와도 안 맞는 것을 이름 차례로 돌려준다. 칸 이름은 안 본다(게임마다 다르다)
 * ponytail: 참조를 끝까지 따라가 이펙트 · 드롭 프리팹이나 모든 맵을 가리키는 설정까지 닿을 수 있다. 다시 넘기기는 맵마다 한 번이고 남은 이름을 찍어 AI 가 안펼침 이유로 옮긴다. 16134 실측은 출현기 → 웨이브 → 스폰 → 프리팹으로 끝났다. 헛도는 게임이 나오면 따라갈 깊이를 줄인다
 */
export function 안본프리팹(파일들: readonly 펼친파일[], 빌드: Record<string, unknown>, 출현기: readonly string[], 장면: string): string[] {
  const 할것: [string, string, unknown][] = [];
  const 프리팹 = new Set<string>();
  // 장면 꼬리가 붙은 파일은 장면 칸이 비어도 그 장면 것이다(장면값파일있나와 같은 기준)
  for (const f of 파일들) {
    if (!출현기.some((k) => f.종류 === `${k}@${장면}` || (f.종류 === k && f.장면 === 장면))) continue;
    for (const v of Object.values(f.칸)) {
      const m = typeof v === 'string' ? 참조글.exec(v) : null;
      if (m === null) continue;
      if (m[2] === 'GameObject') 프리팹.add(m[1]!);
      else 할것.push([m[2]!, m[1]!, undefined]);
    }
  }
  const 간곳 = new Set<string>();
  const 훑기 = (v: unknown): void => {
    if (Array.isArray(v)) for (const x of v) 훑기(x);
    else if (typeof v === 'object' && v !== null) {
      const o = v as Record<string, unknown>;
      const m = typeof o.이름 === 'string' ? /^([^/]+)\/(.+)$/.exec(o.이름) : null;
      if (m !== null) {
        if (m[1] === 'GameObject') 프리팹.add(m[2]!);
        else 할것.push([m[1]!, m[2]!, o.m_PathID]);
      }
      for (const x of Object.values(o)) 훑기(x);
    }
  };
  for (let x = 할것.pop(); x !== undefined; x = 할것.pop()) {
    const 열쇠 = `${x[0]}/${x[1]}#${String(x[2])}`;
    if (간곳.has(열쇠)) continue;
    간곳.add(열쇠);
    훑기(빌드값(빌드, x[0], x[1], x[2]));
  }
  const 본 = new Set(파일들.map((f) => 맞춤(f.종류)));
  return [...프리팹].filter((p) => !본.has(맞춤(p))).sort();
}

/** 자료 폴더의 값 파일 · 빌드 데이터를 읽어 안본프리팹. 빌드 데이터가 없거나 깨졌으면 빈 목록(다시 열 근거가 없다) */
export function 자료안본프리팹(자료: string, 출현기: readonly string[], 장면: string): string[] {
  let 빌드: Record<string, unknown>;
  try {
    빌드 = 객체(JSON.parse(안전히읽기(자료, 게임자리.빌드데이터, 200_000_000) ?? '{}'));
  } catch {
    return [];
  }
  const 폴더 = join(자료, 게임자리.값파일);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더).filter((x) => x.endsWith('.json'));
  } catch {
    return [];
  }
  const 파일들 = 이름들.flatMap((이름): 펼친파일[] => {
    try {
      const x = 객체(JSON.parse(안전히읽기(폴더, 이름, 2_000_000) ?? 'null'));
      return typeof x.종류 === 'string' && x.종류 !== '' ? [{ 종류: x.종류, 장면: typeof x.장면 === 'string' ? x.장면 : null, 칸: 객체(x.칸) }] : [];
    } catch {
      return [];
    }
  });
  return 안본프리팹(파일들, 빌드, 출현기, 장면);
}
