// 데이터 묶음 칸 읽기와 종류별 값 파일 — 오브젝트의 묶음 칸(예 MonsterAI.TypeData)을 game-types.txt 의 칸 이름으로 get 점 경로로 읽는다. 이름표가 없는 빌드(IL2CPP)는 members 칸 경로로 펼친다 (게임 정보 먼저 쌓기)
// 값 파일 `game-props/<종류>.json` 은 실행 중 읽은 값만 담는다. 빌드 데이터(game-build-data.json)는 전략 계산용이라 여기 섞지 않는다
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Game } from 'control-cli';

import { 게임자리 } from './authoring-game.js';
import { Unity패키지, 이름만 } from './authoring-game-watch-report.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export interface 칸정보 {
  칸: string;
  타입: string;
}
/** 타입 이름(짧은 이름) → 칸 이름 · 타입 — game-types.txt 한 줄이 한 타입이다 */
export type 종류표 = ReadonlyMap<string, readonly 칸정보[]>;

/** 한 묶음에서 읽는 칸 상한 · 묶음 안 묶음을 따라가는 깊이(묶음 → 하위 묶음까지 두 단계) */
const 칸상한 = 60;
const 깊이상한 = 2;
const 표상한 = 2_000_000;
/** 목록 하나에서 읽는 원소 · 오브젝트 하나를 펼칠 때 목록 안에서 보내는 get 수 — 판 도중 펼치기가 조작 함수의 입력을 오래 밀지 않게. 16122 출현기는 7웨이브 · 웨이브마다 스폰 몇 개라 400번 안쪽이다 */
export const 목록원소상한 = 30;
export const 읽기상한 = 500;

/** 같은 종류로 묶는 이름 — `(Clone)` · ` (1)` · `[n]` 꼬리를 뗀다. 값 파일 이름도 이것이다 */
export const 종류 = (경로: string): string => 이름만(경로).replace(/\(Clone\)/g, '').replace(/\s*\(\d+\)$/, '').trim();

/** 맵마다 데이터가 다른 오브젝트(출현기의 웨이브)의 값 파일 종류 `<종류>@<장면>` — 웨이브 넘기기가 출현기에, 손 펼치기가 --장면별 에 쓴다. 나머지는 종류 하나다 */
export const 장면별종류 = (경로: string, 장면: string): string => `${종류(경로)}@${장면}`;

const 짧은 = (타입: string): string => 타입.split('.').pop()!;
const 목록타입 = /^(?:vector|Array|List|HashSet|Queue|Stack)\b|\[\]$/;
/** `[i]` 로 원소를 읽는 목록 — 집합 · 큐 · 스택은 차례 번호가 없어 이름만 */
const 번호목록타입 = /^(?:vector|Array|List)\b|\[\]$/;
const 가리킴 = /^PPtr<\$?([^>]+)>$/;

/** game-types.txt 글 → 표. 한 줄은 `<타입> <칸>:<칸타입> …` */
export function 종류표만들기(글: string): 종류표 {
  const 표 = new Map<string, 칸정보[]>();
  for (const 줄 of 글.split('\n')) {
    const [타입, ...칸들] = 줄.trim().split(/\s+/);
    if (타입 === undefined || 타입 === '') continue;
    표.set(타입, 칸들.flatMap((x) => {
      const 자리 = x.indexOf(':');
      return 자리 < 1 ? [] : [{ 칸: x.slice(0, 자리), 타입: x.slice(자리 + 1) }];
    }));
  }
  return 표;
}

/** 자료 폴더의 game-types.txt — 없거나 못 읽으면 빈 표(묶음 칸은 이름만 보인다) */
export function 종류표읽기(자료: string | undefined): 종류표 {
  return 자료 === undefined ? new Map() : 종류표만들기(안전히읽기(자료, 게임자리.종류표, 표상한) ?? '');
}

/** 묶음 칸 하나의 타입 이름 — 칸의 선언 타입이 표에 있으면 그것, 아니면 값 글 `이름 (네임스페이스.타입)` 의 타입 */
export function 묶음타입(선언타입: string, 값글: unknown, 표: 종류표): string | null {
  if (표.has(짧은(선언타입))) return 짧은(선언타입);
  const 글타입 = typeof 값글 === 'string' ? /\(([^()]+)\)$/.exec(값글)?.[1] : undefined;
  return 글타입 !== undefined && 표.has(짧은(글타입)) ? 짧은(글타입) : null;
}

export interface 묶음읽음 {
  /** `컴포넌트.칸.하위칸` · `컴포넌트.목록[i].칸` → 값 */
  값: Map<string, unknown>;
  /** 목록 칸 — 원소를 못 읽어 이름만, 또는 다 못 읽은 이유(`<경로> — <이유>`) */
  목록칸: string[];
  못읽음: string[];
  /** 이 펼치기에서 목록 안에서 보낸 get 수 — 읽기상한 에 닿으면 목록 안은 더 안 읽는다. 목록 밖 묶음 칸은 세지 않아 늘 읽힌다 */
  읽은수?: number;
  /** 지금 목록 안을 읽는 중인가(겹친 수) */
  목록안?: number;
  /** members 칸 펼치기를 SDK 가 못 한다고 답했다 — 이 펼치기에서는 더 부르지 않는다 */
  옛SDK?: boolean;
}

const 새결과 = (): 묶음읽음 => ({ 값: new Map(), 목록칸: [], 못읽음: [], 읽은수: 0, 목록안: 0 });
const 다읽음 = (r: 묶음읽음): boolean => (r.목록안 ?? 0) > 0 && (r.읽은수 ?? 0) >= 읽기상한;
const 상한글 = (경로: string): string => `${경로} — 읽기 ${읽기상한}번 상한에 닿아 여기서 멈춤`;
/** 목록칸에 남는 옛 SDK 거절 표시 — 「목록 원소라 못 펼친다」 안펼침 이유는 이 기록이 있어야 받는다(authoring-game-fields 안펼친데이터) */
export const 원소거절글 = '원소 [i] 를 못 읽음';
/** 옛 SDK 가 `[i]` 를 거절하는 글 — control_cli 「<경로> 에 <조각> 칸이 없습니다」 */
const 옛SDK = /칸이 없/;

async function 하나읽기(game: Pick<Game, 'get' | 'members'>, 주소: string, 칸: string, 결과: 묶음읽음): Promise<unknown> {
  if ((결과.목록안 ?? 0) > 0) 결과.읽은수 = (결과.읽은수 ?? 0) + 1;
  return game.get(주소, 칸);
}

/**
 * 목록 칸 하나 — 길이(.Count · 배열은 .Length)를 읽고 원소마다 `[i]` 로 내려가 값을 남긴다. 원소가 표에 있는 묶음이면 그 칸까지 읽는다(깊이는 원소의 깊이).
 * 옛 SDK(Cats Go 빌드 59 등)는 `[i]` 를 「칸이 없습니다」로 거절한다 — 그때는 이름과 이유만 남긴다. 그침은 다시 던진다
 */
export async function 목록읽기(game: Pick<Game, 'get' | 'members'>, 주소: string, 경로: string, 표: 종류표, 깊이 = 1, 결과: 묶음읽음 = 새결과(), 그침인가?: (e: unknown) => boolean): Promise<묶음읽음> {
  결과.목록안 = (결과.목록안 ?? 0) + 1;
  try {
    await 목록안읽기(game, 주소, 경로, 표, 깊이, 결과, 그침인가);
  } finally {
    결과.목록안 = (결과.목록안 ?? 1) - 1;
  }
  return 결과;
}

async function 목록안읽기(game: Pick<Game, 'get' | 'members'>, 주소: string, 경로: string, 표: 종류표, 깊이: number, 결과: 묶음읽음, 그침인가?: (e: unknown) => boolean): Promise<void> {
  const 해본다 = async (칸: string): Promise<{ v: unknown } | { 왜: string }> => {
    try {
      return { v: await 하나읽기(game, 주소, 칸, 결과) };
    } catch (e) {
      if (그침인가?.(e) === true) throw e;
      return { 왜: e instanceof Error ? e.message : String(e) };
    }
  };
  let 길이: number | null = null;
  for (const 끝 of ['Count', 'Length']) {
    if (다읽음(결과)) break;
    const r = await 해본다(`${경로}.${끝}`);
    // 길이는 값 파일에 안 넣는다 — 게임 데이터가 아니고 원소 칸이 이미 말해 준다
    if ('v' in r && typeof r.v === 'number' && Number.isInteger(r.v) && r.v >= 0) {
      길이 = r.v;
      break;
    }
  }
  if (길이 === null) {
    결과.목록칸.push(다읽음(결과) ? 상한글(경로) : 경로);
    return;
  }
  const n = Math.min(길이, 목록원소상한);
  for (let i = 0; i < n; i += 1) {
    if (다읽음(결과)) {
      결과.목록칸.push(`${상한글(경로)} — ${길이}개 중 ${i}개까지`);
      return;
    }
    const 원소 = `${경로}[${i}]`;
    const r = await 해본다(원소);
    if ('왜' in r) {
      if (i === 0 && 옛SDK.test(r.왜)) {
        결과.목록칸.push(`${경로} — ${원소거절글}(옛 SDK 일 수 있다): ${r.왜}`);
        return;
      }
      결과.못읽음.push(원소);
      continue;
    }
    결과.값.set(원소, r.v);
    // 데이터 묶음(game-types.txt 는 게임 오브젝트에 안 붙은 묶음만 담는다)을 가리키는 원소만 따라간다 — 다른 장면 오브젝트의 살아 있는 값은 안 읽는다
    const 타입 = 묶음타입('', r.v, 표);
    if (타입 !== null && 깊이 <= 깊이상한) await 묶음읽기(game, 주소, 원소, 타입, 표, 깊이, 결과, 그침인가);
    else if (표.size === 0 && 깊이 <= 깊이상한 && 객체값('', r.v)) await 칸펼쳐읽기(game, 주소, 원소, 깊이, 결과, 그침인가);
  }
  if (다읽음(결과)) 결과.목록칸.push(상한글(경로));
  else if (길이 > n) 결과.목록칸.push(`${경로} — ${길이}개 중 ${n}개만`);
}

/** 이름표 없이 따라갈 객체 값 — 엔진 밖 오브젝트(ScriptableObject 등)의 `이름 (네임스페이스.타입)` 이나 일반 클래스 · 구조체의 기본 글 `네임스페이스.타입`. 엔진 · .NET 타입은 안 따라간다 */
export function 객체값(선언타입: string, 값: unknown): boolean {
  const 글 = typeof 값 === 'string' ? 값 : '';
  const 클래스 = /^[A-Za-z_]\w*(?:[.+][A-Za-z_]\w*)+$/.test(글) && (선언타입 === '' || [`.${짧은(선언타입)}`, `+${짧은(선언타입)}`].some((x) => 글.endsWith(x)));
  const 타입 = /^.* \(([^()]+)\)$/s.exec(글)?.[1] ?? (클래스 ? 글 : '');
  return 타입 !== '' && !Unity패키지.test(타입) && !타입.startsWith('System.');
}

/** 이름표(game-types.txt)가 없는 빌드(IL2CPP)의 묶음 칸 — `members <주소> <경로>`(caps nested · Unity SDK 0.14.0 · Godot SDK 0.2.0)가 준 값 칸은 담고, 객체 칸은 깊이 상한까지 한 번 더, 번호 목록 칸은 목록읽기 로 원소까지 간다. 옛 SDK 면 이유만 목록칸에 남기고 이 펼치기에서는 더 안 부른다. 목록 안 읽기 상한에 닿았으면 목록읽기 가 표시를 남긴다 */
export async function 칸펼쳐읽기(game: Pick<Game, 'get' | 'members'>, 주소: string, 경로: string, 깊이 = 1, 결과: 묶음읽음 = 새결과(), 그침인가?: (e: unknown) => boolean): Promise<묶음읽음> {
  if (결과.옛SDK === true || 다읽음(결과)) return 결과;
  let r: Awaited<ReturnType<Game['members']>>;
  try {
    if ((결과.목록안 ?? 0) > 0) 결과.읽은수 = (결과.읽은수 ?? 0) + 2;
    // 다른 장면 오브젝트의 컴포넌트는 살아 있는 값이라 안 따라간다 — SDK 칸 경로는 엔진 기본 클래스까지 따라가 컴포넌트만 gameObject 가 읽힌다
    if (await game.get(주소, `${경로}.gameObject`).then(() => true, (e: unknown) => { if (그침인가?.(e) === true) throw e; return false; })) return 결과;
    r = await game.members(주소, 경로);
  } catch (e) {
    if (그침인가?.(e) === true) throw e;
    const 왜 = e instanceof Error ? e.message : String(e);
    결과.옛SDK = /칸 펼치기|SDK .*올립니다/.test(왜);
    (결과.옛SDK ? 결과.목록칸 : 결과.못읽음).push(결과.옛SDK ? `${경로} — ${왜}` : 경로);
    return 결과;
  }
  for (const f of [...r.fields, ...r.properties].filter((x) => x.static !== true).slice(0, 칸상한)) {
    const 하위 = `${경로}.${f.name}`;
    if (번호목록타입.test(f.type) && 깊이 < 깊이상한) await 목록읽기(game, 주소, 하위, new Map(), 깊이 + 1, 결과, 그침인가);
    else if (목록타입.test(f.type)) 결과.목록칸.push(하위);
    else if (객체값(f.type, f.value)) await (깊이 < 깊이상한 ? 칸펼쳐읽기(game, 주소, 하위, 깊이 + 1, 결과, 그침인가) : null);
    else if (f.value !== undefined && f.value !== null) 결과.값.set(하위, f.value);
  }
  return 결과;
}

/**
 * 묶음 칸 하나를 칸 이름 표로 읽는다. 경로는 `컴포넌트.칸` — 하위 칸은 `경로.하위칸` 점 경로로 get 한다.
 * 하위 칸이 또 표에 있는 묶음이면 한 단계 더 따라간다(최대 두 단계). 목록은 목록읽기 로 원소까지 내려간다(깊이가 남았을 때만).
 * 그침인가 가 참인 오류(판이 끝나 세기를 그쳤다)는 칸 하나의 실패로 삼키지 않고 다시 던진다 — 반쯤 읽은 값이 값 파일로 굳지 않게
 */
export async function 묶음읽기(game: Pick<Game, 'get' | 'members'>, 주소: string, 경로: string, 타입: string, 표: 종류표, 깊이 = 1, 결과: 묶음읽음 = 새결과(), 그침인가?: (e: unknown) => boolean): Promise<묶음읽음> {
  for (const { 칸, 타입: 칸타입 } of (표.get(타입) ?? []).slice(0, 칸상한)) {
    if (다읽음(결과)) {
      결과.목록칸.push(상한글(경로));
      return 결과;
    }
    const 하위 = `${경로}.${칸}`;
    if (목록타입.test(칸타입)) {
      if (깊이 < 깊이상한 && 번호목록타입.test(칸타입)) await 목록읽기(game, 주소, 하위, 표, 깊이 + 1, 결과, 그침인가);
      else 결과.목록칸.push(하위);
      continue;
    }
    const 가리키는것 = 가리킴.exec(칸타입)?.[1];
    if (가리키는것 !== undefined) {
      // 엔진 자산(그림 · 프리팹)을 가리키는 칸은 값이 아니다. 표에 있는 묶음만 따라간다
      if (표.has(짧은(가리키는것)) && 깊이 < 깊이상한) await 묶음읽기(game, 주소, 하위, 짧은(가리키는것), 표, 깊이 + 1, 결과, 그침인가);
      continue;
    }
    try {
      결과.값.set(하위, await 하나읽기(game, 주소, 하위, 결과));
    } catch (e) {
      if (그침인가?.(e) === true) throw e;
      결과.못읽음.push(하위);
    }
  }
  return 결과;
}

export interface 값파일 {
  종류: string;
  장면: string | null;
  읽은때: string;
  출처: '실행 중';
  칸: Record<string, unknown>;
  목록칸: string[];
  /** 펼칠 때 게임 부품에 볼 칸이 하나도 없었다 — 값 줄을 요구하지 않는다(authoring-game-values) */
  칸없음?: true;
  /** 읽은 펼치기의 판(아래 펼침판) — 없으면 1(옛 펼치기) */
  펼침판?: number;
  /** 값을 바꾸는 치트로 본 값이다 — 근거로 안 센다 */
  치트?: true;
  /** 웨이브 넘기기(authoring-game-info)로 진행만 넘겨 본 값이거나, 함수 부르기 · 웨이브 넘기기 뒤 같은 판에서 본 값이다(authoring-game-cheat-mark 진행만덧) — 쓴 call 과 함께 남긴다. 데이터 값은 안 바뀌어 정적 데이터 칸은 근거가 되고, 승패 근거로는 안 쓴다 */
  진행만?: true;
  call?: string[];
  /** 풀에 꺼진 채 있는 것을 읽은 값이다 — 케이스는 켜진 인스턴스만 읽어 같은 길로 못 읽는다. 켜진 채 다시 읽으면 덮인다 */
  꺼진채?: true;
  /** 그 장면에 들어온 판 기록부터 이 값을 읽은 부름까지의 조작 도우미 · 정보 모으기 차례(authoring-game-made-path) — 케이스 준비 단계로 옮긴다 */
  만든길?: string[];
}

/** 종류 이름 → 파일 이름 — 경로 글자는 `_` 로. 글자를 바꾸거나 잘랐으면 원래 종류의 짧은 해시를 붙인다(`Enemy Fast` 와 `Enemy_Fast` 가 한 파일로 접히지 않게) */
export function 값파일이름(종류: string): string {
  const 글자 = 종류.replace(/[^\p{L}\p{N}_.@-]+/gu, '_').replace(/^\.+/, '_').slice(0, 80) || '_';
  return `${글자 === 종류 ? 글자 : `${글자}-${createHash('sha1').update(종류).digest('hex').slice(0, 6)}`}.json`;
}

/**
 * 펼치기가 게임 부품을 가르는 방식의 판 — 바꾸면 하나 올린다. 옛 판에서 칸 없이 읽은 값 파일은 다시 읽는다.
 * 2: 12-13 엔진 부품을 엔진별 형태로 구분(그 전에는 Unity. 접두사가 Unity.BossRoom.* 게임 부품까지 빼 BRMO 값 파일 87건 중 86건이 빈 채 남았다)
 */
export const 펼침판 = 2;

export const 값파일있나 = (자료: string, 종류: string): boolean => existsSync(join(자료, 게임자리.값파일, 값파일이름(종류)));

const 값파일글상한 = 2_000_000;

/** 옛 펼침판에서 칸 없이 읽은 파일 — 칸없음을 믿지 않는다. 다시 읽고(넘겨본값다시읽을까), 그 전까지 값 줄 면제도 안 준다(authoring-game-values) */
export const 옛빈것 = (x: { 칸없음?: unknown; 펼침판?: unknown } | null): boolean => x?.칸없음 === true && (typeof x.펼침판 === 'number' ? x.펼침판 : 1) < 펼침판;

/** 그 종류의 값 파일에 붙은 표시 */
const 표시읽기 = (자료: string, 종류: string): { 치트: boolean; 진행만: boolean; 꺼진채: boolean; 옛빈것: boolean } => {
  try {
    const x = JSON.parse(안전히읽기(join(자료, 게임자리.값파일), 값파일이름(종류), 값파일글상한) ?? 'null') as { 치트?: unknown; 진행만?: unknown; 꺼진채?: unknown; 칸없음?: unknown; 펼침판?: unknown } | null;
    return { 치트: x?.치트 === true, 진행만: x?.진행만 === true, 꺼진채: x?.꺼진채 === true, 옛빈것: 옛빈것(x) };
  } catch {
    return { 치트: false, 진행만: false, 꺼진채: false, 옛빈것: false };
  }
};

/**
 * 이미 있는 값 파일을 다시 읽어 덮을까 — 치트 값은 웨이브 넘기기 · 보통 판 읽기가 덮고(옛 정보 모으기는 웨이브 넘기기에도 치트를 달았다),
 * 웨이브 넘기기 값은 보통 판 읽기가 덮는다(살아 있는 칸도 근거가 된다). 풀에서 꺼진 채 읽은 값은 켜진 채 읽은 값이면 웨이브 넘기기 중이어도 덮는다 —
 * 케이스는 켜진 인스턴스만 읽어서, 켜진 채 읽은 판의 만든길이 있어야 같은 길로 읽힌다(2026-12-03 #16145 레벨 2~5 식물).
 * 옛 펼침판에서 칸 없이 읽은 값은 언제든 다시 읽는다 — 첫 읽기가 정본이라 빈 채로 영영 남는다(#1472)
 */
export const 넘겨본값다시읽을까 = (자료: string, 종류: string, 넘기는중: boolean, 꺼진채읽기 = false): boolean => {
  const x = 표시읽기(자료, 종류);
  return x.치트 || x.옛빈것 || (!넘기는중 && x.진행만) || (!꺼진채읽기 && x.꺼진채);
};

/**
 * 값 파일을 쓴다 — 이미 있으면 안 덮는다(첫 읽기가 정본). 다만 치트 값 위에는 웨이브 넘기기 · 보통 판의 값이, 웨이브 넘기기 값 위에는 보통 판의 값이, 옛 펼침판의 빈 값 위에는 치트 밖 값이 덮는다.
 * 못 써도 던지지 않고 이유를 돌려준다
 */
export function 값파일쓰기(자료: string, 기록: 값파일, 가릴것: (글: string) => string = (글) => 글): string | null {
  try {
    mkdirSync(join(자료, 게임자리.값파일), { recursive: true, mode: 0o755 });
    const 경로 = join(자료, 게임자리.값파일, 값파일이름(기록.종류));
    // 자식이 심은 링크를 따라 쓰지 않게 지우고 wx 로 쓴다
    if (기록.치트 !== true && 넘겨본값다시읽을까(자료, 기록.종류, 기록.진행만 === true, 기록.꺼진채 === true)) rmSync(경로, { force: true });
    writeFileSync(경로, 가릴것(`${JSON.stringify(기록, null, 1)}\n`), { flag: 'wx', mode: 0o644 });
    return null;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EEXIST' ? null : e instanceof Error ? e.message : String(e);
  }
}
