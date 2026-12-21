// 값 파일의 숫자 필드가 지도에 다 들었나 — CLI 로 펼쳐 남긴 값 파일 칸마다 지도 줄(같은 이름 data 칸 · 대봄)이나 안옮김 이유를 요구한다. 빌드 데이터 인스턴스마다 펼쳤나 · 속성 규칙 줄이 있나도 본다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ⑥)
// 16116 은 심을 때 이동 속도처럼 게임이 쓰는 수치가 지도에 줄도 없어 케이스로 못 갔다(2026-11-29 사용자 「또 추가로 누락되는 게 없는지」 · 「빌드 데이터가 아니라 cli 로 확인한 데이터」)
// 16119 는 식물 하나 · 악마 하나만 펼치고 못 심음 · 비용 규칙 줄 없이 끝났다 — 인스턴스 · 판정 칸 · 막는 물체 · 비용 칸마다 세게 했다(2026-11-29 사용자 「범용성 있게 다른 게임에도」)
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { type 지도줄, 받는이유 } from './authoring-game-find.js';
import { type 값파일읽음, 값줄들 } from './authoring-game-values.js';
import { type 판기록, 참조글 } from './authoring-learn-check.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

type 줄 = Pick<지도줄, 'kind' | 'key' | 'name' | 'learned'>;
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 끝이름 = (칸: string): string => 칸.split('.').at(-1)!;
const 산줄들 = (줄들: readonly 줄[]): 줄[] => 줄들.filter((x) => x.learned !== null && x.learned.belief !== 'OVERTURNED');

/** 대봄 안의 자리 칸을 모두 — 조건 · 셈 안까지. 값파일 — 값 파일 자리만 `<종류>\0<칸>` 으로, 아니면 칸 이름만(오브젝트 자리 포함) */
function 대봄칸들(v: unknown, 들: Set<string>, 값파일만: boolean): void {
  if (Array.isArray(v)) for (const x of v) 대봄칸들(x, 들, 값파일만);
  else if (typeof v === 'object' && v !== null) {
    const o = v as Record<string, unknown>;
    if (글인가(o.칸) && (글인가(o.값파일) || (!값파일만 && 글인가(o.주소)))) 들.add(값파일만 ? `${o.값파일 as string}\u0000${o.칸}` : o.칸);
    for (const x of Object.values(o)) 대봄칸들(x, 들, 값파일만);
  }
}
// 대봄 맨 위가 { 값파일, 칸 } 이면 값 없는 틀린 형태다 — 안쪽 자리(값 · 조건 · 셈)만 센다
const 대본칸 = (줄들: readonly 줄[], 값파일만: boolean): Set<string> => {
  const 들 = new Set<string>();
  for (const x of 산줄들(줄들)) for (const v of Object.values(객체(객체(x.learned!.data).대봄))) 대봄칸들(v, 들, 값파일만);
  return 들;
};

/**
 * 값 파일(판 기록 형태 — authoring-learn-check 값파일기록들)의 숫자 칸 가운데 지도에 없는 것 `<종류>.<칸>`.
 * 덮였다 = 그 종류의 값 줄 data 에 같은 이름 칸이 있거나 data.안옮김칸 에 그 칸 이유가 있거나, 어느 줄 대봄이 그 칸을 가리키거나, 값 줄에 data.안옮김(종류 통째)이 있다. 판 기록 없음 같은 이유는 안 받는다
 */
export function 필드빠짐(줄들: readonly 줄[], 값파일기록: readonly 판기록[]): string[] {
  const 대본 = 대본칸(줄들, true);
  return 값파일기록.flatMap((r) => {
    if (r.값파일 === undefined) return [];
    const { 종류, 칸 } = r.값파일;
    const 값줄 = 값줄들(줄들, 종류);
    const 데이터들 = 값줄.map((x) => 객체(x.learned!.data));
    // 종류 통째 안옮김은 그 종류 자기 줄(열쇠 끝이 종류)만 — 다른 줄이 글에 이름을 적었다고 통째로 빠지지 않게
    if (값줄.some((x) => x.key.split(':').at(-1) === 종류 && 받는이유(객체(x.learned!.data).안옮김))) return [];
    return Object.entries(칸).flatMap(([k, v]) =>
      typeof v !== 'number' || 대본.has(`${종류}\u0000${k}`) || 데이터들.some((d) => Object.hasOwn(d, k) || 받는이유(객체(d.안옮김칸)[k])) ? [] : [`${종류}.${k}`]);
  });
}

// 파이썬이 typetree 타입의 빈칸을 지운다(unsigned int → unsignedint)
const 수타입 = /^(?:int|uint|float|double|long|ulong|short|ushort|byte|sbyte|char|longlong|unsigned(?:int|short|longlong|char)|U?Int(?:8|16|32|64)|SInt(?:8|16|32|64))$/i;

/** 숫자 필드가 있는 빌드 타입마다 그 인스턴스 이름(game-types.txt · game-build-data.json) — 없으면 빈 표. 부르는 쪽이 한 번 읽어 넘긴다(빌드 데이터가 수백 MB 일 수 있다) */
export function 빌드인스턴스(자료: string): Map<string, string[]> {
  const 표 = 안전히읽기(자료, 게임자리.종류표, 2_000_000) ?? '';
  let 값: Record<string, unknown> = {};
  try {
    값 = 객체(JSON.parse(안전히읽기(자료, 게임자리.빌드데이터, 200_000_000) ?? '{}'));
  } catch {
    // 깨진 빌드 데이터는 단서가 없는 것과 같다
  }
  const 들 = new Map<string, string[]>();
  for (const 줄글 of 표.split('\n')) {
    const [타입, ...칸들] = 줄글.trim().split(/\s+/);
    if (타입 === undefined || 타입 === '' || !칸들.some((c) => 수타입.test(c.split(':')[1] ?? ''))) continue;
    // 같은 이름 애셋은 꺼낼 때 「이름#<path_id>」 가 된다 — 실행 중 참조 글에는 이름만 나온다
    들.set(타입, [...new Set(Object.keys(객체(값[타입])).map((k) => k.replace(/#\d+$/, '')))]);
  }
  return 들;
}

/**
 * 켜진 채 다시 읽을 값 파일 — 풀에서 꺼진 채만 읽은(꺼진채) 종류. 그 오브젝트가 생기는 행동으로 만들어 켜진 채 읽으면 파일이 덮여 빠진다.
 * 못 만들면 어느 줄이든 data.못만듦 { "<종류>": "<이유>" } 에 적는다 — 케이스 작성이 그 이유를 보류 근거로 쓴다(2026-12-03 #16145 레벨 2~5 식물을 맵에 들어가자마자 읽었다)
 */
export function 꺼진채남음(값파일: readonly 값파일읽음[], 줄들: readonly 줄[]): string[] {
  const 닫힘 = new Set(산줄들(줄들).flatMap((x) => Object.entries(객체(객체(x.learned!.data).못만듦)).flatMap(([k, v]) => (받는이유(v) ? [k] : []))));
  return 값파일.filter((f) => f.꺼진채 === true && !닫힘.has(f.종류)).map((f) => f.종류);
}

/** 안펼침 이유 — 어느 줄이든 data.안펼침 { "<타입>" | "<타입>/<인스턴스>" | "<타입>/<앞부분>*": "<이유>" } */
/** 「목록 원소라 못 펼친다」 류 — 옛 SDK 가 `[i]` 를 거절하던 때의 이유. 16120 이 빌드 59 에서 적은 이유가 SDK 0.14 빌드(16123)에서도 웨이브를 막았다 */
const 목록이유 = /(?:목록|배열)\s*원소|\[(?:\d+|i)\]/;
/** 집합 · 사전 · 큐는 새 SDK 도 차례 번호로 못 읽는다 — 그 이유는 늘 받는다 */
const 번호없는목록 = /HashSet|Dictionary|Queue|Stack|집합|사전/;
const 안펼침이유 = (줄들: readonly 줄[], 원소거절: boolean): string[] =>
  산줄들(줄들).flatMap((x) => Object.entries(객체(객체(x.learned!.data).안펼침)).flatMap(([k, v]) => (받는이유(v) && (원소거절 || !목록이유.test(String(v)) || 번호없는목록.test(String(v))) ? [k] : [])));

/**
 * 빌드 데이터 인스턴스 가운데 CLI 로 안 펼친 것 `<타입>/<인스턴스>`. 펼쳤다 = 어느 값 파일에 그 인스턴스를 가리키는 참조 칸이 있고 그 아래 숫자 칸이 있다.
 * 못 펼치면 data.안펼침 에 이유를 적는다. 타입 통째 이유는 게임 오브젝트가 그 타입을 참조하지 않을 때(엔진 · 라이브러리 설정)만 받는다.
 * 「목록 원소라 못 펼친다」 이유는 원소거절(값 파일 목록칸에 옛 SDK 가 `[i]` 를 거절한 기록이 있다)일 때만 받는다
 */
export function 안펼친데이터(인스턴스: ReadonlyMap<string, readonly string[]>, 줄들: readonly 줄[], 값파일기록: readonly 판기록[], 원소거절 = false): string[] {
  const 펼친 = new Set<string>();
  const 참조된 = new Set<string>();
  for (const r of 값파일기록) {
    const 칸 = r.값파일?.칸 ?? {};
    for (const [k, v] of Object.entries(칸)) {
      const m = typeof v === 'string' ? 참조글.exec(v) : null;
      if (m === null) continue;
      참조된.add(m[2]!);
      if (Object.entries(칸).some(([j, w]) => typeof w === 'number' && j.startsWith(`${k}.`))) 펼친.add(`${m[2]}/${m[1]}`);
    }
  }
  const 이유 = 안펼침이유(줄들, 원소거절);
  // 「<타입>/*」 처럼 앞부분이 빈 별표는 타입 통째와 같다 — 참조된 타입을 빼 주지 않는다
  const 앞부분 = (k: string): string | null => (/^[^/]+\/[^*]+\*$/.test(k) ? k.slice(0, -1) : null);
  return [...인스턴스].flatMap(([타입, 이름들]) =>
    이름들.flatMap((이름) => {
      const 열쇠 = `${타입}/${이름}`;
      const 덮음 = 펼친.has(열쇠) || 이유.some((k) => k === 열쇠 || 열쇠.startsWith(앞부분(k) ?? '\u0000') || (k === 타입 && !참조된.has(타입)));
      return 덮음 ? [] : [열쇠];
    }));
}

/** 안 펼친 인스턴스를 타입마다 「타입 안펼친수/전체」로 */
export function 안펼친요약(전체: ReadonlyMap<string, readonly string[]>, 빠짐: readonly string[]): string[] {
  const 수 = new Map<string, number>();
  for (const k of 빠짐) 수.set(k.split('/')[0]!, (수.get(k.split('/')[0]!) ?? 0) + 1);
  return [...수].map(([t, n]) => `${t} ${n}/${전체.get(t)?.length ?? n}`);
}

const json읽기 = (자료: string, 이름: string): Record<string, unknown> => {
  try {
    return 객체(JSON.parse(안전히읽기(join(자료, 'game-nav'), 이름, 20_000_000) ?? '{}'));
  } catch {
    return {};
  }
};
const 맵파일들 = (자료: string): string[] => {
  try {
    return readdirSync(join(자료, 'game-nav')).sort();
  } catch {
    return [];
  }
};
// 「PathBlock_L3 (2)」 → 「PathBlock_L」 — 같은 묶음의 번호를 뗀다
const 묶음이름 = (경로: string): string => {
  const 끝 = 경로.split('/').at(-1)!;
  return 끝.replace(/\s*\(\d+\)$/, '').replace(/[\d_\s-]+$/, '') || 끝;
};

/**
 * 속성 규칙이 빠진 것 — 판정 칸(값 파일의 Is · Has · Can 참거짓 칸과 심기 지도가 물은 칸) · 막는 물체 묶음(맵 훑기가 --막음 으로 읽은 오브젝트 이름) · 비용 칸(판정 칸 「…Enough<재화>」의 재화 단어가 든 숫자 칸)마다.
 * 덮였다 = 어느 줄 data.속성 에 그 이름이 있거나, 대봄이 그 칸을 가리키거나, data.안옮김칸 에 그 칸 이유가 있다. 값 줄에 같은 이름으로 적은 것은 규칙 줄이 아니라 안 친다
 */
export function 속성빠짐(자료: string, 줄들: readonly 줄[], 값파일기록: readonly 판기록[]): string[] {
  const 판정 = new Set<string>();
  const 재화 = new Set<string>();
  const 수칸 = new Set<string>();
  for (const r of 값파일기록) {
    for (const [k, v] of Object.entries(r.값파일?.칸 ?? {})) {
      const 이름 = 끝이름(k);
      if (typeof v === 'number') 수칸.add(이름);
      if (typeof v !== 'boolean' || !/^(?:Is|Has|Can)[A-Z]/.test(이름)) continue;
      판정.add(이름);
      const m = /Enough([A-Z][A-Za-z]*)$/.exec(이름);
      if (m !== null) 재화.add(m[1]!);
    }
  }
  const 막음 = new Set<string>();
  for (const f of 맵파일들(자료)) {
    const 몸 = json읽기(자료, f);
    if (f.endsWith('-심기지도.json') && 글인가(몸.판정)) for (const k of 몸.판정.split(',')) 판정.add(끝이름(k.trim()));
    if (/-[0-9a-f]{8}\.json$/.test(f) && Array.isArray(몸.못심음)) for (const x of 몸.못심음) if (글인가(객체(x).이름)) 막음.add(묶음이름(객체(x).이름 as string));
  }
  // 재화 단어가 단어 머리에 와야 한다 — 「AP」 가 MapWidth 에 걸리지 않게(「ConstructMeatnum」 · 「meatCost」 는 걸린다)
  const 비용 = [...수칸].filter((c) => [...재화].some((w) => new RegExp(`(?:^${w === w.toUpperCase() ? w.toLowerCase() : w[0]!.toLowerCase() + w.slice(1)}|(?<![A-Z])${w})`).test(c)));
  const 산 = 산줄들(줄들);
  // 막는 물체는 경로째(「Obstacles/Rock」) · 별표(「PathBlock_L*」)로 적어도 묶음 이름으로 본다
  const 적은 = new Set(산.flatMap((x) => [객체(x.learned!.data).속성].flat().filter(글인가).map((s) => {
    const 묶음 = s.split('/').at(-1)!.replace(/\*$/, '');
    return 막음.has(묶음) ? 묶음 : 끝이름(s);
  })));
  const 뺀 = new Set(산.flatMap((x) => Object.entries(객체(객체(x.learned!.data).안옮김칸)).flatMap(([k, v]) => (받는이유(v) ? [끝이름(k)] : []))));
  const 대본 = new Set([...대본칸(줄들, false)].map(끝이름));
  const 칸빠짐 = (c: string): boolean => !적은.has(c) && !뺀.has(c) && !대본.has(c);
  return [...[...판정].filter(칸빠짐), ...[...막음].filter(칸빠짐), ...비용.filter(칸빠짐)];
}
