// 웨이브 넘기기를 다시 열 이유와 다시 넘길 때의 기다림. 그 장면 출현기 값 파일이 가리키는 빌드 데이터에서 참조를 따라가 나오는 프리팹 가운데 아직 값 파일이 없는 것 (도메인/게임 §3.10 "게임 정보 먼저 쌓기" ③)
// 16133 은 풀 세기 결함(#1160 전)으로 끝 웨이브까지 넘기고도 풀에서 나온 적 · 보스를 못 셌다. 맵마다 한 번이라 다시 넘길 길이 없었다(2026-12-02 감시 세션 이슈 5)
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { 종류 } from './authoring-game-bundles.js';
import { 깃발읽기 } from './authoring-game-info-args.js';
import { 정적칸, 참조글 } from './authoring-learn-check.js';
import type { 나온것 } from './authoring-game-play-spawns.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export interface 펼친파일 { 종류: string; 장면: string | null; 칸: Record<string, unknown>; 진행만?: true }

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

/** 장면 꼬리가 붙은 파일은 장면 칸이 비어도 그 장면 것이다 */
const 출현기파일인가 = (f: 펼친파일, 출현기: readonly string[], 장면: string): boolean => 출현기.some((k) => f.종류 === `${k}@${장면}` || (f.종류 === k && f.장면 === 장면));

/**
 * 그 장면 출현기 값 파일에 웨이브 데이터가 있나 — 엔진 참조 표기("<인스턴스> (<이름공간>.<타입>)") 칸과 그 아래 칸이 있거나, 웨이브 넘기기 · 함수 부르기 뒤 같은 판에서 남긴 파일(진행만)이다.
 * 진행만도 받는 것은 웨이브 설정을 참조 없이 출현기 안에 바로 두는 게임 때문이다(그 게임은 참조 표기 칸이 없다).
 * 없으면(옛 SDK 가 목록 원소를 못 읽음) 웨이브 넘기기가 펼치기만 한다. 16134 는 손 펼치기로 웨이브 데이터가 다 있는 출현기 파일이 진행만 표시가 없어 펼치기만에 갇혔다
 */
export const 웨이브데이터있나 = (파일들: readonly 펼친파일[], 출현기: readonly string[], 장면: string): boolean =>
  파일들.some((f) => 출현기파일인가(f, 출현기, 장면) && (f.진행만 === true || Object.keys(정적칸(f.칸)).length > 0));

/**
 * 출현기(넘기기가 부르는 오브젝트 종류)의 그 장면 값 파일 참조 칸에서 시작해 빌드 데이터의 `{ 이름: "<타입>/<인스턴스>" }` 참조를 따라간다.
 * GameObject 참조는 프리팹이다. 모은 프리팹을 이름 차례로 돌려준다(안본프리팹은 그 가운데 값 파일이 없는 것). 칸 이름은 안 본다(게임마다 다르다)
 * ponytail: 참조를 끝까지 따라가 이펙트 · 드롭 프리팹이나 모든 맵을 가리키는 설정까지 닿을 수 있다. 다시 넘기기는 맵마다 한 번이고 남은 이름을 찍어 AI 가 안펼침 이유로 옮긴다. 16134 실측은 출현기 → 웨이브 → 스폰 → 프리팹으로 끝났다. 헛도는 게임이 나오면 따라갈 깊이를 줄인다
 */
export function 출현프리팹(파일들: readonly 펼친파일[], 빌드: Record<string, unknown>, 출현기: readonly string[], 장면: string): string[] {
  const 할것: [string, string, unknown][] = [];
  const 프리팹 = new Set<string>();
  for (const f of 파일들) {
    if (!출현기파일인가(f, 출현기, 장면)) continue;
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
  return [...프리팹].sort();
}

/** 출현프리팹 가운데 어느 값 파일 종류와도 안 맞는 것 */
const 안본만 = (파일들: readonly 펼친파일[], 전부: readonly string[]): string[] => {
  const 본 = new Set(파일들.map((f) => 맞춤(f.종류)));
  return 전부.filter((p) => !본.has(맞춤(p)));
};
export const 안본프리팹 = (파일들: readonly 펼친파일[], 빌드: Record<string, unknown>, 출현기: readonly string[], 장면: string): string[] => 안본만(파일들, 출현프리팹(파일들, 빌드, 출현기, 장면));

function 값파일읽기(자료: string): 펼친파일[] | null {
  let 이름들: string[];
  const 폴더 = join(자료, 게임자리.값파일);
  try {
    이름들 = readdirSync(폴더).filter((x) => x.endsWith('.json'));
  } catch {
    return null;
  }
  return 이름들.flatMap((이름): 펼친파일[] => {
    try {
      const x = 객체(JSON.parse(안전히읽기(폴더, 이름, 2_000_000) ?? 'null'));
      return typeof x.종류 === 'string' && x.종류 !== '' ? [{ 종류: x.종류, 장면: typeof x.장면 === 'string' ? x.장면 : null, 칸: 객체(x.칸), ...(x.진행만 === true ? { 진행만: true as const } : {}) }] : [];
    } catch {
      return [];
    }
  });
}

/** 자료 폴더의 출현기 값 파일에 웨이브 데이터가 있나 — 부를 때마다 다시 읽는다(펼치기만 뒤에 새 파일을 본다) */
export const 자료웨이브데이터있나 = (자료: string, 출현기: readonly string[]) => (장면: string): boolean => 웨이브데이터있나(값파일읽기(자료) ?? [], 출현기, 장면);

function 자료읽기(자료: string): { 빌드: Record<string, unknown>; 파일들: 펼친파일[] } | null {
  const 파일들 = 값파일읽기(자료);
  if (파일들 === null) return null;
  try {
    return { 빌드: 객체(JSON.parse(안전히읽기(자료, 게임자리.빌드데이터, 200_000_000) ?? '{}')), 파일들 };
  } catch {
    return null;
  }
}

/** 장면마다 출현프리팹 전부와 그 가운데 안 본 것. 값 파일 · 빌드 데이터는 처음 부를 때 한 번 읽는다(빌드 데이터가 수백 MB 일 수 있다). 없거나 깨졌으면 빈 목록(다시 열 근거가 없다) */
export function 자료출현프리팹(자료: string, 출현기: readonly string[]): (장면: string) => { 전부: string[]; 안본: string[] } {
  let 읽음: ReturnType<typeof 자료읽기> | undefined;
  return (장면) => {
    if (읽음 === undefined) 읽음 = 자료읽기(자료);
    if (읽음 === null) return { 전부: [], 안본: [] };
    const 전부 = 출현프리팹(읽음.파일들, 읽음.빌드, 출현기, 장면);
    return { 전부, 안본: 안본만(읽음.파일들, 전부) };
  };
}

export function 자료안본프리팹(자료: string, 출현기: readonly string[]): (장면: string) => string[] {
  const 읽개 = 자료출현프리팹(자료, 출현기);
  return (장면) => 읽개(장면).안본;
}

/** 다시 넘길 때 한 웨이브를 기다리는 상한. 끝없이 내는 웨이브도 여기서 끊는다. 못 본 것이 남아도 펼친 것이 있으면 열림조건이 한 번 더 연다 */
export const 다시넘김단계상한초 = 120;
/** 출현기 프리팹이 이만큼 안 늘면 그 웨이브의 출현은 끝났다고 본다. 같은 종류를 몇 초 간격으로 연달아 내는 웨이브가 많다 */
const 조용한도초 = 10;
/** 이 단계에서 출현기 프리팹이 하나도 안 늘었을 때 기다리는 한도. 웨이브 시작 지연은 보되 아무것도 안 나오는 단계에 상한까지 쓰지 않게 */
const 첫출현한도초 = 30;

/** 출현기 프리팹 가운데 어느 하나라도 앞 센 때보다 늘어난 마지막 초. 센때에 없는 종류는 처음 수와 같다 */
function 마지막늚초(나온: Pick<나온것, '처음' | '센때'>, 프리팹: ReadonlySet<string>): number | null {
  let 앞: Record<string, number> = 나온.처음;
  let 늚: number | null = null;
  for (const 때 of 나온.센때) {
    const 지금 = { ...나온.처음, ...때.수 };
    if (Object.entries(지금).some(([k, n]) => 프리팹.has(맞춤(k)) && n > (앞[k] ?? 0))) 늚 = 때.초;
    앞 = 지금;
  }
  return 늚;
}

/**
 * 다시 넘길 때 이 웨이브를 더 기다리나. 안 본 프리팹이 남았고 · 단계 상한 안이며 ·
 * 이 단계에서 출현기 프리팹이 아직 안 나왔거나(웨이브 시작 지연 · 첫출현한도초까지) 마지막으로 늘어난 뒤 조용한도초가 안 지났으면 기다린다.
 * 웨이브가 저절로 넘어가도 그치지 않는다. 다음 단계가 그 웨이브를 넘겨 버리니 새 웨이브 출현도 늚으로 보고 이어 본다.
 * 초는 세기 시작부터. 16135 겨울 맵은 웨이브마다 앞 종류 20마리를 3초 간격으로 다 낸 뒤에 다음 종류가 나와 3초 기다림으로는 못 봤다(2026-12-02 감시 세션)
 * ponytail: 전부에 탄환 · 효과 프리팹이 섞이면 그것이 늘 때마다 조용한 시간이 다시 시작돼 단계 상한까지 기다린다. 그런 게임이 나오면 적 프리팹만 고른다
 */
export function 더기다릴까(나온: Pick<나온것, '처음' | '센때' | '첫초'> | null, 전부: readonly string[], 안본: readonly string[], 단계시작초: number, 지금초: number): boolean {
  if (나온 === null || 지금초 - 단계시작초 >= 다시넘김단계상한초) return false;
  const 본 = new Set(Object.keys(나온.첫초).map(맞춤));
  if (안본.every((p) => 본.has(맞춤(p)))) return false;
  const 늚 = 마지막늚초(나온, new Set(전부.map(맞춤)));
  return 늚 === null || 늚 < 단계시작초 ? 지금초 - 단계시작초 < 첫출현한도초 : 지금초 - 늚 < 조용한도초;
}

/** 멈춘 채 펼친 종류는 다시 넘기며 기다릴 대상에서 뺀다. 풀에서 나와도 첫초에 안 잡혀 다 봤는지를 못 안다 */
export const 기다릴안본 = (안본: readonly string[], 펼친: readonly string[]): string[] => 안본.filter((p) => !펼친.some((k) => 맞춤(k) === 맞춤(p)));

/**
 * 다시 넘길 때 한 단계의 기다림. 더기다릴까가 참인 동안 간격마다 보고, 치우기 간격마다 돌던 세기를 한 바퀴 기다린 뒤 치운다.
 * 치우지 않으면 120초 가까이 기다리는 동안 적이 지킬 것에 닿아 판이 진다. 판이 끝났으면(판중 거짓) 그친다
 */
export async function 다시넘김기다리기(o: {
  나온: () => Pick<나온것, '처음' | '센때' | '첫초'> | null; 전부: readonly string[]; 안본: readonly string[]; 시작: number; 단계시작: number; 마감: number;
  판중: () => Promise<boolean>; 한바퀴: () => Promise<unknown>; 치우기: (() => Promise<unknown>) | null; 간격ms: number; 치우기간격ms: number; 지금?: () => number;
}): Promise<void> {
  const 지금 = o.지금 ?? Date.now;
  const 초 = (t: number): number => (t - o.시작) / 1000;
  let 친때 = 지금();
  while (지금() < o.마감 && 더기다릴까(o.나온(), o.전부, o.안본, 초(o.단계시작), 초(지금())) && (await o.판중())) {
    await new Promise((다음) => setTimeout(다음, o.간격ms));
    if (o.치우기 === null || 지금() - 친때 < o.치우기간격ms) continue;
    // 펼치는 중인 적을 없애지 않게 돌던 세기가 끝난 뒤 치운다
    await o.한바퀴();
    await o.치우기();
    친때 = 지금();
  }
}

/** 앞서 웨이브 넘기기가 부른 출현기 종류를 곳마다 — 정보 모으기 기록 인자를 깃발읽기로 다시 읽는다. 그 곳 기록이 없으면 모든 기록을 합친 것(클리어만 한 맵). 남은 일 목록이 다시 넘길 맵을 셀 때 쓴다 */
export function 넘기기출현기(자료: string): (곳: string) => string[] {
  const 폴더 = join(자료, 게임자리.조작기록);
  let 이름들: string[] = [];
  try {
    이름들 = readdirSync(폴더).filter((x) => x.endsWith('-정보모으기.json'));
  } catch {
    // 기록이 없으면 출현기 단서가 없다
  }
  const 곳마다 = new Map<string, Set<string>>();
  const 모두 = new Set<string>();
  for (const 이름 of 이름들) {
    try {
      const 인자 = 객체(JSON.parse(안전히읽기(폴더, 이름, 2_000_000) ?? 'null')).인자;
      const 깃발 = Array.isArray(인자) && 인자.every((x) => typeof x === 'string') ? 깃발읽기(인자) : '인자 없음';
      if (typeof 깃발 === 'string') continue;
      const 들 = 곳마다.get(깃발.곳) ?? new Set<string>();
      for (const 주소 of [깃발.웨이브.주소, ...깃발.부름들.map((x) => x.주소)]) [들, 모두].forEach((x) => x.add(종류(주소)));
      곳마다.set(깃발.곳, 들);
    } catch {
      // 깨진 기록은 출현기 단서가 없는 것과 같다
    }
  }
  return (곳) => [...(곳마다.get(곳) ?? 모두)];
}
