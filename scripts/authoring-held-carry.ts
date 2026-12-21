// 보류 근거 이어받기 — 앞 작성이 디바이스에서 해 보고 정한 보류의 기록을, 빌드와 그 요구사항의 기획서 문장이 그대로일 때 다음 작성에 근거로 넘긴다 (작성-결정.md "보류 근거 이어받기")
// 같은 보류 7건을 이어받을 때마다 디바이스에서 다시 해 봤다(CAT 88분 · MDA 80분). 앞 기록이 이번 기록이 아니라서다
import { chownSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { 앱비교자리, 이번기록들 as 앱이번기록들 } from './authoring-app-compare.js';
import { 앱배움자리 } from './authoring-app-learned.js';
import { 이번기록들 as 게임이번기록들 } from './authoring-check-game-held.js';
import { 기획서해시, 바탕에서읽기, 바탕에쓰기 } from './authoring-diff-carry.js';
import { 새파일, 파일상한 } from './authoring-game-carry.js';
import { 게임자리 } from './authoring-game.js';
import { 넘긴근거이름, 요구번호, 이어받은기록 } from './authoring-held-carried.js';
import { 표읽기 } from './authoring-md-table.js';
import { 계정섞였나 } from './authoring-reverse.js';
import { 새로쓰기, 안전히읽기, 폴더인가 } from './authoring-screens-keep-io.js';
import { 가리기 } from './authoring-spec-differs.js';

/** 다음 작성에 넘기는 보류 근거 한 건. 보류 줄 하나와 그 줄이 댄 기록이다 */
export interface 넘긴근거 {
  /** 보류 줄 출처 칸의 요구사항 번호 */
  요구: string[];
  /** 그 요구사항들의 기획서 문장 해시 */
  기획서: string;
  /** 그 기록을 남긴 앱 · 게임 빌드 번호 */
  빌드: string;
  /** 보류 이유. 비밀번호는 가렸다 */
  사유: string;
  기록: { 이름: string; 글: string }[];
}

/** 작성 한 건의 재료. 자식을 띄우기 전에 받아 오고, 끝날 때 같은 재료로 다음 작성에 넘긴다 */
export interface 근거넘김 {
  /** 작업 바탕. 저장 자리는 `<바탕>/held-evidence/<접두사>.json` */
  바탕: string;
  접두사: string;
  트리: string;
  자료: string;
  /** 자료 폴더 안의 기록 폴더. 게임은 game-play, 앱은 app-try 다 */
  기록자리: string;
  빌드: string;
  /** 이번 작성이 쓰는 기획서 버전의 요구사항 번호 → 문장 */
  문장: ReadonlyMap<string, string>;
  이어받은: readonly 넘긴근거[];
  /** 작성을 시작할 때 케이스 목록의 요구사항 번호 → 그 줄들. 이번 작성이 건드리지 않은 요구사항을 가른다 */
  시작: ReadonlyMap<string, string>;
}

const 저장폴더 = 'held-evidence';
const 저장상한 = 16_000_000;
const 사유상한 = 500;
// 기록 이름은 자식이 쓴 줄에서 온다. 경로 글자가 든 이름은 받지 않는다(기록 폴더 밖을 못 가리키게)
const 기록형태 = /\d{17}-[^\s)·,/\\]+?\.json/g;
const 이름형태 = /^\d{17}-[^\s)·,/\\]+\.json$/;

const 문자열들 = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');

/** 케이스 목록 요구사항 표의 줄 */
const 표줄들 = (트리: string, 접두사: string): Record<string, string>[] => 표읽기(안전히읽기(join(트리, 'docs', 'cases'), `${접두사}.md`, 4_000_000) ?? '', '요구사항');
/** 요구사항 번호 → 출처 칸에 그 번호가 든 줄들. 맨 앞 번호 열은 줄을 추가하면 밀리니 뺀다 */
function 요구줄들(줄들: readonly Record<string, string>[]): Map<string, string> {
  const 모음 = new Map<string, string[]>();
  for (const 줄 of 줄들) {
    const 글 = Object.entries(줄).filter(([k]) => k !== '요구').map(([, v]) => v).join(' | ');
    for (const r of new Set((줄['출처'] ?? '').match(요구번호) ?? [])) 모음.set(r, [...(모음.get(r) ?? []), 글]);
  }
  return new Map([...모음].map(([r, 글들]) => [r, 글들.sort().join('\n')]));
}

/** 기록 폴더. 게임은 판 기록(game-play), 앱은 해 본 기록(app-try)이다 */
export const 근거기록자리 = (게임: boolean): string => (게임 ? 게임자리.조작기록 : 앱배움자리.기록);
/** 빠른 검사가 이번 케이스 세션 기록으로 받는 것. 게임과 앱은 가르는 표시가 다르다 */
export const 이번근거들 = (자료: string, 게임: boolean): Set<string> => (게임 ? 게임이번기록들(자료) : 앱이번기록들(자료, 앱비교자리.케이스시작));
const 기록인가 = (x: unknown): x is { 이름: string; 글: string } =>
  typeof x === 'object' && x !== null && typeof (x as { 이름?: unknown }).이름 === 'string' && 이름형태.test((x as { 이름: string }).이름) && typeof (x as { 글?: unknown }).글 === 'string';
const 넘긴근거인가 = (x: unknown): x is 넘긴근거 => {
  if (typeof x !== 'object' || x === null) return false;
  const { 요구, 기획서, 빌드, 사유, 기록 } = x as Record<string, unknown>;
  return 문자열들(요구) && 요구.length > 0 && typeof 기획서 === 'string' && typeof 빌드 === 'string' && typeof 사유 === 'string' && Array.isArray(기록) && 기록.every(기록인가);
};

/** 저장해 둔 보류 근거. 형식이 틀린 줄은 뺀다 */
export const 넘긴근거읽기 = (바탕: string, 접두사: string): 넘긴근거[] => 바탕에서읽기(바탕, 저장폴더, 접두사, 저장상한).filter(넘긴근거인가);

/**
 * 자식을 띄우기 전. 저장해 둔 보류 근거 가운데 빌드와 요구사항의 기획서 문장이 지금과 같은 것만 그 기록을 자료 폴더에 받아 오고 held-carried.json 에 적는다.
 * 같은 이름의 기록이 이미 있으면(이어하기) 그대로 둔다. 받아 온 기록은 수정 시각을 1970년으로 두어 이번 기록으로 세지 않는다. 그 요구사항의 보류 줄에서만 근거가 된다
 */
export function 근거이어받기(o: Omit<근거넘김, '이어받은' | '시작'>, 자식: { uid: number; gid: number } | null): { 넘김: 근거넘김; 안넘김: number } {
  const 저장 = 넘긴근거읽기(o.바탕, o.접두사);
  const 맞는 = 저장.filter((x) => x.빌드 === o.빌드 && x.기획서 === 기획서해시(x.요구, o.문장));
  const 자리 = join(o.자료, o.기록자리);
  if (맞는.length > 0 && !폴더인가(자리)) {
    mkdirSync(자리); // 링크나 파일이 그 자리에 있으면 던진다. 부르는 쪽이 받아 이어받지 않고 간다
    if (자식 !== null) chownSync(자리, 자식.uid, 자식.gid);
  }
  for (const x of 맞는) for (const r of x.기록) 새파일(join(자리, r.이름), r.글, new Date(0), 자식);
  const 파일 = join(o.자료, 넘긴근거이름);
  if (맞는.length === 0) rmSync(파일, { force: true });
  else 새로쓰기(파일, JSON.stringify(맞는.map((x) => ({ 요구: x.요구, 기록: x.기록.map((r) => r.이름), 사유: x.사유 }))));
  return { 넘김: { ...o, 이어받은: 맞는, 시작: 요구줄들(표줄들(o.트리, o.접두사)) }, 안넘김: 저장.length - 맞는.length };
}

/**
 * 끝낼 때 다음 작성에 넘길 근거. 요구사항 표의 보류 줄 가운데 빠른 검사가 받는 기록(이번 케이스 세션 기록, 그 요구사항으로 이어받은 기록)을 댄 줄을 지금 빌드로 넘긴다.
 * 이어받은 근거는 이번 작성이 그 요구사항의 보류 줄을 다시 적었으면 위에서 다시 정하고, 적지 않았으면(중간에 중단 · 일반 케이스만 씀) 그대로 넘긴다
 */
export function 넘길근거들(n: 근거넘김, 이번: ReadonlySet<string>, 비밀: readonly string[]): 넘긴근거[] {
  const 줄들 = 표줄들(n.트리, n.접두사);
  // 이번 작성이 시작 때와 같게 둔 요구사항(중간에 중단 · 안 다룸)은 이어받은 근거를 그대로 넘긴다. 줄을 변경했으면 아래에서 다시 정한다.
  // 보류 줄로 다시 적었으면 그 줄이 댄 기록으로 저장하고, 보류가 아닌 줄로 변경했으면 넘기지 않는다
  const 끝 = 요구줄들(줄들);
  const 그대로 = (r: string): boolean => 끝.get(r) === n.시작.get(r);
  const 넘긴 = new Map<string, Set<string>>();
  for (const x of n.이어받은) for (const r of x.기록) 넘긴.set(r.이름, new Set([...(넘긴.get(r.이름) ?? []), ...x.요구]));
  const 기록폴더 = join(n.자료, n.기록자리);
  const 목록: 넘긴근거[] = [];
  for (const 줄 of 줄들) {
    const 출처 = 줄['출처'] ?? '';
    const 까닭 = /보류 — (.+)$/.exec(출처)?.[1];
    if (까닭 === undefined) continue;
    const 요구 = [...new Set(출처.match(요구번호) ?? [])].sort();
    if (요구.every(그대로)) continue;
    const 기획서 = 기획서해시(요구, n.문장);
    if (기획서 === null || !/해 본 것:/.test(까닭) || !폴더인가(기록폴더)) continue;
    const 받는 = 이어받은기록(넘긴, 출처);
    const 기록 = [...new Set([...까닭.matchAll(기록형태)].map((m) => m[0]))]
      .filter((이름) => 이번.has(이름) || 받는.has(이름))
      .flatMap((이름) => {
        // 판 기록은 게임 파일 이어받기와 같은 상한(2MB)까지 넘긴다
        const 글 = 안전히읽기(기록폴더, 이름, 파일상한);
        if (글 === null) console.error(`[작성] 보류 근거 기록을 못 읽어 다음 작성에 넘기지 않는다(없음 · 링크 · 2MB 넘음): ${이름}`);
        return 글 === null || 계정섞였나([글], 비밀) ? [] : [{ 이름, 글 }];
      });
    if (기록.length > 0) 목록.push({ 요구, 기획서, 빌드: n.빌드, 사유: 가리기(까닭, 비밀).slice(0, 사유상한), 기록 });
  }
  목록.push(...n.이어받은.filter((x) => x.요구.every(그대로)));
  return 바이트상한까지(목록, 저장상한);
}

/** JSON 으로 쓴 크기(UTF-8 바이트)가 상한 안에 들 때까지 뒤에서부터 뺀다. 읽는 쪽(안전히읽기)이 바이트로 재고, 한글은 글자당 3바이트라서다 */
export function 바이트상한까지<T>(목록: readonly T[], 상한: number): T[] {
  const 크기 = 목록.map((x) => Buffer.byteLength(JSON.stringify(x)) + 1);
  let 합 = 1 + 크기.reduce((a, b) => a + b, 0);
  let 끝 = 목록.length;
  while (끝 > 0 && 합 > 상한) 합 -= 크기[--끝] ?? 0;
  return 목록.slice(0, 끝);
}

/** run.ts 가 자식을 띄우기 전에 부른다. 빌드 번호를 모르면 같은지 볼 수 없어 받지도 넘기지도 않는다. 실패해도 작성은 간다 */
export function 근거이어받기알림(번호: number, o: Omit<근거넘김, '이어받은' | '시작' | '빌드'> & { 빌드: string | null }, 자식: { uid: number; gid: number } | null): 근거넘김 | undefined {
  if (o.빌드 === null) return undefined;
  try {
    const { 넘김, 안넘김 } = 근거이어받기({ ...o, 빌드: o.빌드 }, 자식);
    if (넘김.이어받은.length + 안넘김 > 0) console.error(`[작성] ${String(번호)}번 — 앞 작성의 보류 근거 ${String(넘김.이어받은.length)}건을 이어받았다(디바이스에서 다시 해 보지 않는다) · 빌드 · 기획서 문장이 달라 이어받지 않음 ${String(안넘김)}건`);
    return 넘김;
  } catch (e) {
    console.error(`[작성] ${String(번호)}번 — 앞 작성의 보류 근거를 못 이어받았다(작성은 간다): ${e instanceof Error ? e.message : String(e)}`);
    return undefined;
  }
}

/** 끝낼 때(중지 포함) 자식을 거둔 뒤 저장한다. finally 에서 부르므로 재료 계산까지 어떤 실패도 던지지 않는다 */
export function 근거넘기기(n: 근거넘김, 재료: () => { 이번: ReadonlySet<string>; 비밀: readonly string[] }): void {
  try {
    const { 이번, 비밀 } = 재료();
    const 목록 = 넘길근거들(n, 이번, 비밀);
    바탕에쓰기(n.바탕, 저장폴더, n.접두사, JSON.stringify(목록));
    if (목록.length > 0) console.error(`[작성] 다음 작성에 보류 근거 ${String(목록.length)}건을 넘긴다`);
  } catch (e) {
    console.error(`[작성] 보류 근거를 다음 작성에 못 넘겼다: ${e instanceof Error ? e.message : String(e)}`);
  }
}
