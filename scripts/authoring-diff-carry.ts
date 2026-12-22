// 기획서와 다름 이어받기 — 앞 작성이 정한 기획서와 다름을 빌드 · 기획서 문장 · 케이스 내용이 그대로일 때 다음 작성이 다시 실행하지 않게 넘기고, 그 Fail 순간의 사진과 화면 글을 남긴다 (작성-결정.md "기획서와 다름 이어받기")

import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';

import { 다름건수상한, 다름문장상한, 다름모양검사, 다름화면상한, type 기획서다름 } from '../apps/admin/src/authoring/specDiffers.js';
import { 다름기준밖이유, 다름읽기, 배운값만번호들, 이어받은다름파일, 출처읽개 } from './authoring-app-differs.js';
import { Fail찾기 } from './authoring-fail-why.js';
import { 내용때표, 케이스해시 } from './authoring-file-times.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 인증헤더, 한번더건다 } from './authoring-io.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';
import { 케이스파일들 } from './authoring-progress.js';
import type { 폰갈래 } from './authoring-run3-env.js';
import { 종류들, 폰판들 } from './authoring-run3-phone-base.js';
import { 웹기록머리 } from './authoring-run3-web-fail.js';
import { 사진옆화면글 } from './authoring-screen-text.js';
import { 새로쓰기, 안전히읽기, 안전히읽기바이트, 폴더인가 } from './authoring-screens-keep-io.js';
import { 가리기, 늦은빨강줄들, type 늦은줄, 다름화면건수, 웹판들 } from './authoring-spec-differs.js';

/** 다음 작성에 넘기는 기획서와 다름 한 건. 빌드 · 기획서 문장 · 케이스 가운데 하나라도 지금과 다르면 넘기지 않고 다시 실행해 본다 */
export interface 넘긴다름 {
  tcId: string;
  /** 그 Fail 한 줄. 비밀번호는 가렸다 */
  statement: string;
  /** 그 Fail 순간 화면 글. 비밀번호와 시험 계정 이름은 가렸다 */
  screen?: string;
  /** 그 Fail 을 본 앱 · 게임 빌드 번호 */
  build: string;
  /** 케이스 출처 요구사항의 기획서 문장 해시 */
  prd: string;
  /** 케이스 조각 해시(held 줄 뺌). 같은 프로시저의 다른 케이스를 수정해도 그대로다 */
  case: string;
}

/** 작성 한 건의 이어받기 재료. 자식을 띄우기 전에 만들고, 끝날 때 같은 재료로 넘길 목록을 저장한다 */
export interface 다름넘김 {
  /** 작성마다 사라지지 않는 작업 바탕. 저장 자리는 `<바탕>/spec-differs/<접두사>.json` */
  바탕: string;
  접두사: string;
  결과폴더: string;
  트리: string;
  /** 이 애플리케이션의 케이스 폴더(`tests/<폴더>`) */
  케이스폴더: string;
  빌드: string;
  /** 이번 작성이 쓰는 기획서 버전의 요구사항 번호 → 문장 */
  문장: ReadonlyMap<string, string>;
  /** 자식을 띄우기 전 시각. 실행 기록이 이보다 늦으면 이번 작성에서 다시 확인한 것이다 */
  시작: number;
  이어받은: ReadonlyMap<string, 넘긴다름>;
  /** 자료 폴더. 출처가 모두 화면에서 배운 값뿐인 표시를 실행 명령과 같은 기준으로 빼는 데 쓴다(배운값만번호들). 없으면 그 기준은 보지 않는다 */
  자료?: string;
}

const 저장폴더 = 'spec-differs';
// 접두사가 파일 이름이 된다. 경로 글자를 막는다(authoring-game-carry 와 같은 형태)
const 접두사형태 = /^[A-Za-z0-9_-]{1,40}$/;
const 저장상한 = 16_000_000;
const 케이스상한 = 4_000_000;
const 표상한 = 16_000_000;
const 화면상한 = 64 * 1024 * 1024;
/** 서버 사진 업로드 상한과 같다(apps/admin authoring/screenshotRoutes) */
const 사진상한 = 4 * 1024 * 1024;
const 요구번호 = /[A-Z][A-Z0-9]*-REQ-\d{3}/g;

const 넘긴다름인가 = (x: unknown): x is 넘긴다름 => {
  if (typeof x !== 'object' || x === null) return false;
  const { tcId, statement, screen, build, prd, case: 케이스 } = x as Record<string, unknown>;
  return typeof build === 'string' && typeof prd === 'string' && typeof 케이스 === 'string' && 다름모양검사([{ tcId, statement, ...(screen === undefined ? {} : { screen }) }]) !== null;
};

/** 작업 바탕 `<폴더>/<접두사>.json` 의 목록. 없거나 못 읽으면 빈 것으로 본다(한 번 더 실행할 뿐이다) */
export function 바탕에서읽기(바탕: string, 폴더: string, 접두사: string, 상한: number): unknown[] {
  if (!접두사형태.test(접두사)) return [];
  try {
    const 몸: unknown = JSON.parse(안전히읽기(join(바탕, 폴더), `${접두사}.json`, 상한) ?? '[]');
    return Array.isArray(몸) ? 몸 : [];
  } catch {
    return [];
  }
}

/**
 * 작업 바탕 `<폴더>/<접두사>.json` 을 새로 쓴다. 새 이름에 쓰고 이름을 바꿔 읽는 쪽이 반쯤 쓴 파일을 안 보게 한다. 짐작 못 할 이름을 `wx` 로 만들어 심어 둔 링크를 따라가지 않는다.
 * ponytail: 같은 애플리케이션을 두 작성이 함께 실행하면 나중에 끝난 쪽 목록만 남는다. 잃은 것은 다음 작성에서 한 번 더 실행할 뿐이다
 */
export function 바탕에쓰기(바탕: string, 폴더: string, 접두사: string, 글: string): void {
  if (!접두사형태.test(접두사)) throw new Error(`접두사 ${접두사} 는 파일 이름으로 못 쓴다`);
  const 자리 = join(바탕, 폴더);
  mkdirSync(자리, { recursive: true, mode: 0o700 });
  if (!폴더인가(자리)) throw new Error(`${자리} 가 폴더가 아니다`);
  const 임시 = join(자리, `.${접두사}.${randomUUID()}`);
  try {
    writeFileSync(임시, 글, { mode: 0o600, flag: 'wx' });
    renameSync(임시, join(자리, `${접두사}.json`));
  } finally {
    rmSync(임시, { force: true });
  }
}

/** 저장해 둔 기획서와 다름. 형식이 틀린 줄은 뺀다 */
export const 넘긴다름읽기 = (바탕: string, 접두사: string): 넘긴다름[] => 바탕에서읽기(바탕, 저장폴더, 접두사, 저장상한).filter(넘긴다름인가);
export const 넘긴다름쓰기 = (바탕: string, 접두사: string, 목록: readonly 넘긴다름[]): void => 바탕에쓰기(바탕, 저장폴더, 접두사, JSON.stringify(목록));

/** 케이스 출처 칸의 요구사항 번호와 그 기획서 문장의 해시. 번호가 없거나 지금 기획서에 없는 번호가 있으면 null(기획서와 비교할 수 없어 넘기지 않는다) */
export function 기획서해시(출처칸들: readonly string[], 문장: ReadonlyMap<string, string>): string | null {
  const 번호들 = [...new Set(출처칸들.flatMap((x) => x.match(요구번호) ?? []))].sort();
  if (번호들.length === 0 || 번호들.some((r) => !문장.has(r))) return null;
  return createHash('sha256').update(번호들.map((r) => `${r}\t${문장.get(r)!}`).join('\n')).digest('hex');
}

/** 케이스 폴더의 케이스마다 조각 해시. 구간을 못 가르는 프로시저 파일(K19 · K20 어긋남)은 조각이 선언뿐이라 케이스 글을 비교할 수 없어 뺀다 */
export function 케이스해시들(케이스폴더: string): Map<string, string> {
  return new Map(
    [...케이스파일들(케이스폴더)].flatMap((f) =>
      케이스조각들(안전히읽기(케이스폴더, f, 케이스상한) ?? '')
        .filter((c) => c.프로시저?.갈림 !== false)
        .map((c) => [c.tcId, 케이스해시(c.글)] as const),
    ),
  );
}

/** 기획서와 다름 이어받기 · 화면 글 · 사진을 쓰는 작성인가. 게임 종류는 'GAME' 이라 'APP' 만 보면 게임이 빠진다 */
export const 다름쓰는작성 = (종류: string | undefined, 펀QA: boolean): boolean => (종류 === 'APP' || 종류 === 'GAME') && !펀QA;

/** 저장본의 케이스 조각 · 출처 요구사항의 기획서 문장이 지금과 같고 출처 칸이 기준 안인가. 빌드는 부르는 쪽이 본다 */
function 지금도맞개(o: { 트리: string; 케이스폴더: string; 문장: ReadonlyMap<string, string>; 자료?: string }): (x: 넘긴다름) => boolean {
  const 출처들 = 출처읽개(o.트리);
  const 해시 = 케이스해시들(o.케이스폴더);
  const 배운값만 = 배운값만번호들(o.자료);
  return (x) => x.case === 해시.get(x.tcId) && x.prd === 기획서해시(출처들(x.tcId), o.문장) && 다름기준밖이유(undefined, 출처들(x.tcId), 배운값만) === null;
}

/** 이어받은 것 가운데 지금도 그대로인 것. 이번 작성이 그 케이스를 수정 · 삭제했거나 출처 요구사항 줄을 수정 · 삭제했으면 완료 보고에 싣지 않는다 */
export function 지금도맞는이어받은(n: 다름넘김): Map<string, 넘긴다름> {
  if (n.이어받은.size === 0) return new Map();
  const 맞다 = 지금도맞개(n);
  return new Map([...n.이어받은].filter(([, x]) => 맞다(x)));
}

/**
 * 자식을 띄우기 전. 저장해 둔 기획서와 다름 가운데 빌드 · 기획서 문장 · 케이스 조각이 지금과 같은 것만 결과 폴더 spec-differs-carried.txt 에 적는다.
 * 다름읽기가 이 파일도 읽어 실행 명령이 다시 실행하지 않는다. 하나라도 다르면 넘기지 않고 다시 실행해 본다. 이어하기도 저장본으로 새로 쓴다
 */
export function 다름이어받기(o: Omit<다름넘김, '시작' | '이어받은'>, 시작 = Date.now()): { 넘김: 다름넘김; 안넘김: number } {
  const 저장 = 넘긴다름읽기(o.바탕, o.접두사);
  const 맞다 = 저장.length === 0 ? () => false : 지금도맞개(o);
  const 이어받은 = new Map(저장.filter((x) => x.build === o.빌드 && 맞다(x)).map((x) => [x.tcId, x] as const));
  const 파일 = 이어받은다름파일(o.결과폴더);
  if (이어받은.size === 0) rmSync(파일, { force: true });
  else 새로쓰기(파일, [...이어받은.values()].map((x) => `${x.tcId} 앞 작성이 정한 기획서와 다름 · ${x.statement.replace(/\s+/g, ' ').slice(0, 200)}\n`).join(''));
  return { 넘김: { ...o, 시작, 이어받은 }, 안넘김: 저장.length - 이어받은.size };
}

/**
 * 그 Fail 실행 뒤로 케이스 파일 내용이 그대로인가. 실행 명령은 부를 때마다 결과 폴더 file-times.json 에 파일마다 [내용 해시, 그 내용이 된 때] 를 적는다(authoring-file-times).
 * 표의 때가 그 실행보다 늦으면 수정한 뒤 그 케이스를 다시 실행하지 않았고, 지금 내용이 표와 다르면 수정한 뒤 실행 명령을 부르지 않았다. 둘 다 그 Fail 은 지금 케이스 것이 아닐 수 있다.
 * 판정 줄의 수정은 케이스가 쓰는 도우미를 수정한 때일 수 있어 비교하지 않는다. 파일 이름은 자식이 쓴 줄에서 오므로 tests 밖을 가리키면 읽지 않는다
 */
function 내용그대로개(결과폴더: string, 트리: string): (줄: 늦은줄) => boolean {
  let 표: Record<string, unknown> = {};
  try {
    const 몸: unknown = JSON.parse(안전히읽기(결과폴더, 내용때표, 표상한) ?? '{}');
    if (typeof 몸 === 'object' && 몸 !== null) 표 = 몸 as Record<string, unknown>;
  } catch {
    // 깨진 표는 빈 표다. 넘기지 않고 다음 작성에서 한 번 더 실행할 뿐이다
  }
  return (줄) => {
    const 때 = 표[줄.파일];
    if (!Array.isArray(때) || typeof 때[0] !== 'string' || typeof 때[1] !== 'number' || 때[1] > (줄.실행 ?? 0)) return false;
    if (isAbsolute(줄.파일) || 줄.파일.split(/[\\/]/).includes('..')) return false;
    const 글 = 안전히읽기(join(트리, 'tests'), 줄.파일, 케이스상한);
    return 글 !== null && 케이스해시(글) === 때[0];
  };
}

/**
 * 끝낼 때 다음 작성에 넘길 목록. 이번 작성에서 다시 확인한 표시는 지금 빌드 · 기획서 문장 · 케이스 해시로, 이어받고 다시 실행하지 않은 것은 그대로 넘긴다.
 * Pass 로 바뀌었거나 기준 밖이거나 실행 기록이 없는 표시는 넘기지 않는다. 이번 시작 전 기록만 있는 표시(이어하기 앞 시도)는 그때 빌드를 몰라 넘기지 않는다.
 * Fail 뒤에 그 케이스 파일을 수정했으면(내용그대로개) 넘기지 않는다. 이어받은 것도 이번 작성이 그 케이스나 출처 요구사항을 수정했으면 넘기지 않는다
 */
export function 넘길다름들(n: 다름넘김, 비밀: readonly string[], 가림: readonly string[]): 넘긴다름[] {
  const 늦은 = 늦은빨강줄들(n.결과폴더);
  const 출처들 = 출처읽개(n.트리);
  const 해시 = 케이스해시들(n.케이스폴더);
  const 그대로 = 내용그대로개(n.결과폴더, n.트리);
  const 배운값만 = 배운값만번호들(n.자료);
  const 화면 = 다름화면읽개(n.결과폴더, n.트리, 가림);
  const 목록: 넘긴다름[] = [];
  for (const tcId of 다름읽기(n.결과폴더)) {
    const 줄 = 늦은.get(tcId);
    const prd = 기획서해시(출처들(tcId), n.문장);
    const 케이스 = 해시.get(tcId);
    if (다름기준밖이유(줄, 출처들(tcId), 배운값만) !== null || prd === null || 케이스 === undefined) continue;
    if (줄 === undefined || 줄.오류 === null || (줄.실행 ?? 0) < n.시작) {
      const 앞 = n.이어받은.get(tcId);
      if (앞 !== undefined && 앞.prd === prd && 앞.case === 케이스) 목록.push(앞);
      continue;
    }
    if (!그대로(줄)) continue;
    const { screen } = 화면(줄);
    const 다름 = { tcId, statement: 가리기(줄.오류.split('\n')[0]!, 비밀).slice(0, 다름문장상한), ...(screen === undefined ? {} : { screen }) };
    if (다름모양검사([다름]) !== null) 목록.push({ ...다름, build: n.빌드, prd, case: 케이스 });
  }
  return 목록.slice(0, 다름건수상한);
}

/** run.ts 가 자식을 띄우기 전에 부른다. 빌드 번호를 모르면 빌드가 같은지 볼 수 없어 이어받지도 넘기지도 않는다. 실패해도 작성은 간다 */
export function 다름이어받기알림(번호: number, o: Omit<다름넘김, '시작' | '이어받은' | '빌드'> & { 빌드: string | null }): 다름넘김 | undefined {
  if (o.빌드 === null) return undefined;
  try {
    const { 넘김, 안넘김 } = 다름이어받기({ ...o, 빌드: o.빌드 });
    if (넘김.이어받은.size + 안넘김 > 0) console.error(`[작성] ${String(번호)}번 — 앞 작성의 기획서와 다름 ${String(넘김.이어받은.size)}건을 이어받았다(다시 실행하지 않는다) · 빌드 · 기획서 문장 · 케이스가 달라 이어받지 않음 ${String(안넘김)}건`);
    return 넘김;
  } catch (e) {
    console.error(`[작성] ${String(번호)}번 — 앞 작성의 기획서와 다름을 못 이어받았다(작성은 간다): ${e instanceof Error ? e.message : String(e)}`);
    return undefined;
  }
}

/** 끝낼 때(중지 포함) 자식을 거둔 뒤 저장한다. 작성 결과와 상관없는 덧일이고 finally 에서 부르므로 가릴 값 계산까지 어떤 실패도 던지지 않는다 */
export function 다름넘기기(n: 다름넘김, 가림재료: () => { 비밀: readonly string[]; 가림: readonly string[] }): void {
  try {
    const { 비밀, 가림 } = 가림재료();
    const 목록 = 넘길다름들(n, 비밀, 가림);
    넘긴다름쓰기(n.바탕, n.접두사, 목록);
    if (목록.length > 0) console.error(`[작성] 다음 작성에 기획서와 다름 ${목록.length}건을 넘긴다`);
  } catch (e) {
    console.error(`[작성] 기획서와 다름을 다음 작성에 못 넘겼다: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/** 화면 글에서 가릴 것. 비밀번호와 시험 계정 이름이다. 이름은 4자 이상만(짧은 이름은 화면의 다른 글까지 가린다) */
export function 다름가림(것: { target?: { loginId?: string | null } | null; accounts?: readonly { loginId?: string | null }[] }, 비밀: readonly string[]): string[] {
  return [...비밀, ...[것.target?.loginId, ...(것.accounts ?? []).map((a) => a.loginId)].filter((x): x is string => typeof x === 'string' && x.length >= 4)];
}

/** 단계 사진이 쌓이는 자리(PLATFORM_ARTIFACTS_DIR 기본값). 자식이 쓴 기록의 사진 경로는 이 안의 것만 믿는다 */
const 산출물 = (트리: string): string => join(트리, 'artifacts');

/** 산출물 자리 안의 상대 경로. 밖이면 null */
const 안쪽 = (트리: string, 경로: string): string | null => {
  const 이름 = relative(산출물(트리), 경로);
  return 이름 === '' || 이름.startsWith('..') || isAbsolute(이름) ? null : 이름;
};

/**
 * 기획서와 다름 케이스의 Fail 순간 사진(산출물 자리 안 상대 경로)과 그 옆 화면 파일의 글. 앱 · 게임 · 웹 기록을 본다(웹은 2026-12-20 AHI-F2-08 부터). API 는 사진이 없어 싣지 않는다.
 * 에이전트(root)가 읽는다. 사진 경로는 자식이 쓴 기록에서 오므로 산출물 자리 안의 일반 파일만 본다(링크 · 하드링크 · 자리 밖은 안 읽는다).
 * 글은 겹친 것을 한 번만, 비밀번호 · 시험 계정 이름을 가리고 서버 상한으로 자른다. 기록은 종류마다 한 번만 읽는다
 */
export function 다름화면읽개(결과폴더: string, 트리: string, 가림: readonly string[]): (줄: 늦은줄) => { screen?: string; 사진?: string } {
  const 기록들 = new Map<폰갈래 | '웹', ReadonlyMap<string, 돌린판[]>>();
  const 읽기 = (파일: string): string | null => {
    const 이름 = 안쪽(트리, 파일);
    return 이름 === null ? null : 안전히읽기(산출물(트리), 이름, 화면상한);
  };
  return (줄) => {
    const 종류: 폰갈래 | '웹' | undefined = 줄.머리 === 종류들.앱.기록 ? '앱' : 줄.머리 === 종류들.게임.기록 ? '게임' : 줄.머리 === 웹기록머리 ? '웹' : undefined;
    if (종류 === undefined || 줄.오류 === null) return {};
    if (!기록들.has(종류)) 기록들.set(종류, 종류 === '웹' ? 웹판들(결과폴더) : 폰판들(결과폴더, 종류));
    const 경로 = Fail찾기(기록들.get(종류)!.get(줄.파일), 0, 줄.tcId, 줄.오류)?.재료?.사진;
    const 사진 = 경로 === undefined ? null : 안쪽(트리, 경로);
    if (경로 === undefined || 사진 === null) return {};
    const 글 = 가리기([...new Set((사진옆화면글(종류, 경로, 줄.tcId, 읽기) ?? []).map((x) => x.글))].join(' · '), 가림).slice(0, 다름화면상한);
    const 사진칸 = lstatSync(join(산출물(트리), 사진), { throwIfNoEntry: false })?.isFile() === true ? { 사진 } : {};
    return 글.trim() === '' ? 사진칸 : { ...사진칸, screen: 글 };
  };
}

/**
 * 실을 기획서와 다름 케이스의 Fail 사진을 이 요청 사진 폴더에 `diff-<tcId>.png` 로 업로드하고 못 보낸 사진과 이유를 돌려준다. 작업 폴더는 작성이 완료되면 사라진다.
 * 이번 결과 폴더에 실행 기록이 있는 케이스만 보낸다. 이어받고 다시 실행하지 않은 케이스의 사진은 앞 작성 요청에 있다. 사진은 다름화면읽개가 준 산출물 자리 안 경로다
 */
export async function 다름사진보내기(
  서버: { 주소기지: string; 토큰: string; 번호: number },
  결과폴더: string,
  트리: string,
  목록: readonly 기획서다름[],
  화면: (줄: 늦은줄) => { 사진?: string },
): Promise<string[]> {
  const 늦은 = 늦은빨강줄들(결과폴더);
  const 못보냄: string[] = [];
  for (const { tcId } of 목록.slice(0, 다름화면건수)) {
    const 줄 = 늦은.get(tcId);
    const 사진 = 줄 === undefined ? undefined : 화면(줄).사진;
    if (사진 === undefined) continue;
    const 이름 = `diff-${tcId}.png`;
    try {
      const 몸 = 안전히읽기바이트(산출물(트리), 사진, 사진상한);
      if (몸 === null) throw new Error('일반 파일이 아니거나 4MB 를 넘어 읽지 않았다');
      const 답 = await 한번더건다(() =>
        fetch(`${서버.주소기지}/api/authoring/requests/${String(서버.번호)}/screenshots?name=${encodeURIComponent(이름)}`, {
          method: 'POST',
          headers: { ...인증헤더(서버.토큰), 'content-type': 'application/octet-stream' },
          body: new Uint8Array(몸),
          signal: AbortSignal.timeout(60_000),
        }),
      );
      if (!답.ok) 못보냄.push(`${이름}: ${답.status}`);
    } catch (e) {
      못보냄.push(`${이름}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return 못보냄;
}
