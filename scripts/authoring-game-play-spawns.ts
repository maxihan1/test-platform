// 판 도중 새로 나온 것 — 도중 화면 간격마다 켜진 오브젝트를 종류별로 세고, 지도에 없는 새 종류(처음부터 있던 종류는 풀에서 나온 것)는 처음 보일 때 한 번 펼친다 (도메인/게임 §3.10 「조작 도우미」)
// 판이 끝나면 보스 · 웨이브의 적이 사라져 펼칠 것이 없다 — 보이는 그 자리에서 펼친다. 숨겨 뒀다 켠 것도 find-all(꺼진 것은 뺀다)에 켜지는 순간 나온다
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Found, Game } from 'control-cli';

import { 게임자리 } from './authoring-game.js';
import { 진행만덧 } from './authoring-game-cheat-mark.js';
import { 값파일있나, 넘겨본값다시읽을까, 종류 } from './authoring-game-bundles.js';
import { 새종류펼치기, 펼칠상한 } from './authoring-game-play-expand.js';
import { 값파일들 } from './authoring-game-values.js';
import { 화면그림인가 } from './authoring-game-watch-report.js';

export { 종류, 펼칠상한 };
export { 나온것줄, 맨위만, 펼친파일글 } from './authoring-game-play-spawns-lines.js';
const 이어실패한도 = 3;
/** 판이 끝난 뒤 돌던 세기 · 펼치기를 기다리는 한도 */
const 끝기다림ms = 10_000;
/** 함수를 부르기 전에 처음 목록을 기다리는 한도 — 판 첫 순간에 나온 것이 처음에 섞이지 않게 */
const 준비한도ms = 3_000;

export interface 센때 {
  초: number;
  /** 처음과 수가 다른 종류만 — 장면 전체를 적으면 판 하나에 수만 칸이다 */
  수: Record<string, number>;
}
export interface 펼친기록 {
  종류: string;
  초: number;
  주소: string;
  글?: string[];
  못함?: string;
}
export interface 나온것 {
  간격ms: number;
  /** 판 시작(장면이 바뀌었으면 바뀐 뒤 첫) 목록의 종류별 수 */
  처음: Record<string, number>;
  /** 다시잡음 — 앞 장면에서 센 새것이 없어 바뀐 장면의 첫 목록을 처음으로 다시 잡았다. 아니면 그 뒤는 세지 않았다 */
  장면바뀜: { 초: number; 장면: string; 다시잡음: boolean }[];
  센때: 센때[];
  /** 처음에 없던 종류가 처음 보인 초 · 처음부터 있던 종류는 풀에서 나온 것(세기 주석)이 처음 보인 초 */
  첫초: Record<string, number>;
  화면것: string[];
  지도에없음: string[];
  /** 판 시작(장면이 바뀌었으면 바뀐 뒤 첫) 목록에 있던 종류 가운데 지도에 없는 것 — NavMesh 처럼 처음부터 있던 것은 새것으로 안 세져 한 번도 안 열었다(#16053) */
  처음지도에없음: string[];
  /** 처음지도에없음 종류를 남긴 오브젝트의 조상 종류(맨 위부터). 조상을 나중에 지도에 적으면 막기가 그 아래 이름을 뺀다 */
  처음조상?: Record<string, string[]>;
  펼침: 펼친기록[];
  안펼침: string[];
  /** 앞 판에서 이미 값 파일을 남겨 이번에는 안 펼친 종류 */
  이미펼침?: string[];
}

const 이유 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** 판이 끝나 세기를 그쳤다 — 돌던 펼치기가 판 뒤에 명령을 더 보내지 않게 다음 명령에서 멈춘다. 실패로 세지 않는다 */
class 그침 extends Error {}
const 풀에서나옴 = (f: Found, 처음경로: ReadonlySet<string>, 처음번호: ReadonlySet<string>): boolean => (f.id !== undefined && 처음번호.size > 0 ? !처음번호.has(f.id) : !처음경로.has(f.path)) && 종류(f.path.slice(0, f.path.lastIndexOf('/'))) === 종류(f.path);

/**
 * 맨 위 것만 센다 — 뿌리에 있거나 부모가 처음 목록에 있던 것. 새로 나온 것 안의 뼈 · 부품은 부모가 처음에 없어 빠진다.
 * 경로 순번은 형제가 사라지면 당겨진다 — 부모 자리가 처음과 같아도 부모 번호가 처음에 없던 것이면 새것 안의 부품이다. 하나는 종류마다 풀에서 나온 것(처음 목록에 없고 부모가 같은 종류)을 앞세운다 — 풀은 클론과 같은 이름의 담는 것을 판 시작에 두고 그 아래에 클론을 만들어 둘이 한 종류로 세진다(#16133).
 * ponytail: 새 묶음 오브젝트 아래에 적을 만드는 게임이면 묶음만 세진다 — 그런 게임이 나오면 부모의 종류가 「담는 것」인지 보고 한 칸 더 내려간다
 */
export function 세기(들: readonly Found[], 처음경로: ReadonlySet<string>, 처음번호: ReadonlySet<string> = new Set()): { 수: Record<string, number>; 하나: Map<string, Found> } {
  const 수: Record<string, number> = {};
  const 하나 = new Map<string, Found>();
  const 경로별 = new Map(들.map((f) => [f.path, f]));
  for (const f of 들) {
    const 부모 = f.path.slice(0, f.path.lastIndexOf('/'));
    if (부모 !== '' && !처음경로.has(부모)) continue;
    const 부모번호 = 경로별.get(부모)?.id;
    if (부모번호 !== undefined && 처음번호.size > 0 && !처음번호.has(부모번호)) continue;
    const k = 종류(f.path);
    if (k === '') continue;
    수[k] = (수[k] ?? 0) + 1;
    if (!하나.has(k) || (!풀에서나옴(하나.get(k)!, 처음경로, 처음번호) && 풀에서나옴(f, 처음경로, 처음번호))) 하나.set(k, f);
  }
  return { 수, 하나 };
}

/** 지도(받아 온 지도 · 아직 안 올린 배운 줄)의 글 — 자료 폴더가 없으면 빈 글이라 새 종류는 다 「지도에 없음」이다 */
export function 지도글(자료: string | undefined): string {
  if (자료 === undefined) return '';
  return [게임자리.지도, 게임자리.배운글].map((f) => {
    try {
      return readFileSync(join(자료, f), 'utf8');
    } catch {
      return '';
    }
  }).join('\n');
}

/**
 * 지도 글에 그 이름이 단어로 들어 있나 — 앞뒤가 영문 · 숫자 · `_` 이면 다른 이름의 일부다(「Bot」 이 「BotSpawner」 에 걸리지 않게).
 * ponytail: 글 어디에든 단어로 있으면 있는 것으로 친다 — 지도 요소 이름 · 열쇠만 보려면 지도를 읽어 칸으로 비교한다
 */
export function 지도에있나(지도: string, 이름: string): boolean {
  const 형태 = 이름.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-z0-9_])${형태}(?![A-Za-z0-9_])`).test(지도);
}

/** 값 파일이 있는 종류와 그 가운데 몸체(Animator · SkinnedMeshRenderer 를 가리키는 것)인 종류. 장면별 값 파일(`<종류>@<장면>`)은 어느 장면 것이든 그 종류로 친다 */
export function 값종류들(자료: string | undefined): { 값: Set<string>; 몸체: Set<string> } {
  const 들 = 자료 === undefined ? [] : 값파일들(자료);
  const 뗌 = (k: string): string => k.replace(/@[^@]*$/, '');
  return { 값: new Set(들.flatMap((x) => [x.종류, 뗌(x.종류)])), 몸체: new Set(들.filter((x) => x.몸체 === true).map((x) => 뗌(x.종류))) };
}
/** 처음지도에없음을 남길 때와 다음 플레이를 막을 때 같은 기준으로 아는 종류인지 본다 */
export const 아는종류 = (지도: string, 값: ReadonlySet<string>) => (k: string): boolean => 값.has(k) || 지도에있나(지도, k);

type 셀게임 =Pick<Game, 'findAll' | 'scenes' | 'components' | 'members' | 'get'>;

export interface 세는고리 {
  /** 처음 목록을 셌다(한도 3초) — 함수는 이 뒤에 부른다 */
  준비: Promise<void>;
  /** 함수가 끝난 바로 뒤 — 돌던 세기 · 펼치기가 다음 명령에서 멈춘다(멈추기 · 입력 놓기와 겹치지 않게) */
  그친다: () => void;
  /** 지금까지 센 것(사본 아님) — 처음 목록을 못 셌으면 null. 판 중간 멈춤이 본다 */
  지금: () => 나온것 | null;
  /** 지금 돌던 세기가 끝나고 한 번 더 다 센 뒤(그 사이 나온 종류까지 펼친 뒤) — 웨이브 넘기기가 다음 치우기 전에 기다린다. 세기를 그쳤으면 바로 */
  한바퀴: () => Promise<void>;
  /** 돌던 일을 기다린 뒤 끝 수를 한 번 더 센다(펼치지는 않는다). 돌려준 것은 사본이다. 못 센 일은 한 줄로 */
  끝난다: () => Promise<{ 나온: 나온것 | null; 못함: string | null }>;
}

/** 바로 한 번(처음 목록) 세고 간격마다 다시 센다. 세기가 던져도 함수는 계속 돈다 — 세 번 이어 실패하면 그친다 */
export function 세기시작(게임: 셀게임, 간격ms: number, 시작: number, 지도: string, 자료?: string, 덧?: { 진행만: true; call: string[] }, 부름?: string): 세는고리 {
  const 나온: 나온것 = { 간격ms, 처음: {}, 장면바뀜: [], 센때: [], 첫초: {}, 화면것: [], 지도에없음: [], 처음지도에없음: [], 펼침: [], 안펼침: [] };
  let 처음경로: Set<string> | null = null;
  let 처음번호 = new Set<string>();
  let 장면: string | null = null;
  let 장면그침 = false;
  let 서있다 = true;
  let 허용 = true;
  let 실패 = 0;
  let 이어 = 0;
  let 첫이유: string | undefined;
  let 깨운다: (() => void) | undefined;
  const 묻는다 = async <T,>(일: () => Promise<T>): Promise<T> => {
    if (!허용) throw new 그침();
    const 답 = await 일();
    if (!허용) throw new 그침();
    return 답;
  };
  const 지킨 = {
    findAll: (...a: Parameters<Game['findAll']>) => 묻는다(() => 게임.findAll(...a)),
    scenes: () => 묻는다(() => 게임.scenes()),
    components: (...a: Parameters<Game['components']>) => 묻는다(() => 게임.components(...a)),
    members: (...a: Parameters<Game['members']>) => 묻는다(() => 게임.members(...a)),
    get: (...a: Parameters<Game['get']>) => 묻는다(() => 게임.get(...a)),
  };

  const 한번 = async (펼칠까: boolean): Promise<void> => {
    if (장면그침) return;
    const 들 = await 지킨.findAll('//*');
    const 지금장면 = await 지킨.scenes().then((s) => (typeof s.active === 'string' ? s.active : null), (e: unknown) => {
      if (e instanceof 그침) throw e;
      return null;
    });
    const 초 = (Date.now() - 시작) / 1000;
    const 바뀜 = 처음경로 !== null && 지금장면 !== null && 장면 !== null && 지금장면 !== 장면;
    if (바뀜 && Object.keys(나온.첫초).length > 0) {
      // 앞 장면에서 새것을 셌다(판이 끝나 결과 화면으로 · 다음 스테이지로) — 다른 장면과 비교하면 뜻이 없어 그 뒤는 안 센다
      나온.장면바뀜.push({ 초, 장면: 지금장면!, 다시잡음: false });
      장면그침 = true;
      return;
    }
    if (처음경로 === null || 바뀜) {
      // 메뉴에서 판으로 들어가면 판의 모든 것이 새것이 된다 — 바뀐 장면의 첫 목록을 처음으로 다시 잡는다
      처음경로 = new Set(들.map((f) => f.path));
      처음번호 = new Set(들.flatMap((f) => (f.id === undefined ? [] : [f.id])));
      나온.처음 = 세기(들, 처음경로, 처음번호).수;
      // 값 파일로 몸체임을 본 오브젝트 아래의 뼈대 · 부품 · LOD 는 따로 적을 것이 아니다(처음 목록은 부모가 다 처음에 있어 세기가 그것까지 센다).
      // 몸체가 없는 묶음(맵 · 길찾기 묶음) 아래는 진짜 맵 오브젝트라 남긴다(#16053). 장면 전체를 훑어 종류마다 한 번만 지도 글을 본다
      const { 값, 몸체 } = 값종류들(자료);
      const 아는 = 아는종류(지도, 값);
      const 앎 = new Map<string, boolean>();
      const 아나 = (k: string): boolean => 앎.get(k) ?? 앎.set(k, 아는(k)).get(k)!;
      for (const f of 들) {
        const k = 종류(f.path);
        const 조상 = f.path.split('/').slice(1, -1).map((이름) => 종류(`/${이름}`)).filter((a) => a !== '');
        if (k === '' || 나온.처음지도에없음.includes(k) || 화면그림인가(f.path) || 아나(k) || 조상.some((a) => 몸체.has(a))) continue;
        나온.처음지도에없음.push(k);
        if (조상.length > 0) (나온.처음조상 ??= {})[k] = 조상;
      }
      나온.센때 = [];
      if (바뀜) 나온.장면바뀜.push({ 초, 장면: 지금장면!, 다시잡음: true });
      장면 = 지금장면;
      return;
    }
    장면 ??= 지금장면;
    const { 수, 하나 } = 세기(들, 처음경로, 처음번호);
    const 다른: Record<string, number> = {};
    for (const k of new Set([...Object.keys(수), ...Object.keys(나온.처음)])) if ((수[k] ?? 0) !== (나온.처음[k] ?? 0)) 다른[k] = 수[k] ?? 0;
    나온.센때.push({ 초, 수: 다른 });
    // 함수 부르기 · 웨이브 넘기기 뒤 같은 판이면(치트 표시가 남았다) 조작 도우미 판도 값 파일에 진행만 표시를 단다. 세는 차례마다 한 번 읽는다
    const 이덧 = 덧 ?? 진행만덧(자료, 지금장면 ?? 장면);
    for (const [k, f] of 하나) {
      if (k in 나온.첫초 || ((나온.처음[k] ?? 0) > 0 && !풀에서나옴(f, 처음경로, 처음번호))) continue; // 처음부터 있던 종류는 풀에서 나온 것만 펼친다 — 다른 자리에서 수만 는 것(효과 · 탄환)이 지도에 없음 · 판 중간 멈춤 · 펼칠 상한을 쓰지 않게. 줄었다 다시 나와도(반납 · 재사용) 첫초가 있어 또 안 펼친다
      나온.첫초[k] = 초;
      if (화면그림인가(f.path)) {
        나온.화면것.push(k);
        continue;
      }
      // 지도에 이름만 있고 값 파일이 없는 종류도 펼친다 — #16054 지도는 이름만 적은 줄이 많아 이대로면 값 줄 막기를 비켜 간다
      if (지도에있나(지도, k)) {
        if (자료 === undefined || (값파일있나(자료, k) && !넘겨본값다시읽을까(자료, k, 이덧 !== undefined))) continue;
      } else 나온.지도에없음.push(k);
      await 새종류펼치기({ 나온, 종류: k, 찾음: f, 초, 펼칠까, 게임: 지킨 as unknown as Game, 장면: 지금장면 ?? 장면, 그침인가: (e) => e instanceof 그침, ...(자료 === undefined ? {} : { 자료 }), ...(이덧 === undefined ? {} : { 덧: 이덧 }), ...(부름 === undefined ? {} : { 부름 }) });
    }
  };
  const 해본다 = async (펼칠까: boolean): Promise<void> => {
    try {
      await 한번(펼칠까);
      이어 = 0;
    } catch (e) {
      if (e instanceof 그침) return;
      실패 += 1;
      이어 += 1;
      첫이유 ??= 이유(e);
    }
  };
  let 바퀴 = 0;
  let 도는중 = false;
  const 기다림: { 까지: number; 끝: () => void }[] = [];
  const 풀기 = (): void => {
    for (let i = 기다림.length - 1; i >= 0; i -= 1) if (!서있다 || 이어 >= 이어실패한도 || 기다림[i]!.까지 <= 바퀴) 기다림.splice(i, 1)[0]!.끝();
  };
  const 한번돌기 = async (): Promise<void> => {
    도는중 = true;
    await 해본다(true);
    도는중 = false;
    바퀴 += 1;
    풀기();
  };
  let 첫번끝: () => void = () => {};
  const 첫번 = new Promise<void>((끝) => (첫번끝 = 끝));
  const 고리 = (async (): Promise<void> => {
    await 한번돌기();
    첫번끝();
    while (서있다 && 이어 < 이어실패한도) {
      await new Promise<void>((다음) => {
        const 시계 = setTimeout(다음, 기다림.length > 0 ? 0 : 간격ms); // 한바퀴를 기다리는 쪽이 있으면 바로 다시 센다
        깨운다 = (): void => {
          clearTimeout(시계);
          다음();
        };
      });
      if (!서있다) return;
      await 한번돌기();
    }
  })().finally(풀기);
  const 그친다 = (): void => {
    서있다 = false;
    허용 = false;
    깨운다?.();
    풀기();
  };
  let 준비시계: NodeJS.Timeout | undefined;
  return {
    준비: Promise.race([첫번, new Promise<void>((다음) => (준비시계 = setTimeout(다음, 준비한도ms)))]).finally(() => clearTimeout(준비시계)),
    그친다,
    지금: () => (처음경로 === null ? null : 나온),
    한바퀴: () => new Promise<void>((끝) => { 기다림.push({ 까지: 바퀴 + (도는중 ? 2 : 1), 끝 }); 풀기(); 깨운다?.(); }),
    끝난다: async () => {
      그친다();
      let 시계: NodeJS.Timeout | undefined;
      const 다돎 = await Promise.race([고리.then(() => true), new Promise<boolean>((다음) => (시계 = setTimeout(() => 다음(false), 끝기다림ms)))]);
      clearTimeout(시계);
      // 끝 수 — 판이 끝난 모습. 돌던 일이 안 끝났으면 겹쳐 묻지 않는다
      if (다돎 && 이어 < 이어실패한도) {
        허용 = true;
        await 해본다(false);
        허용 = false;
      }
      return { 나온: 처음경로 === null ? null : structuredClone(나온), 못함: 실패 === 0 ? null : `오브젝트 세기 ${실패}번 못 함: ${첫이유}` };
    },
  };
}
