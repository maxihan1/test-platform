// 게임 작성 파일 이어 받기 — 판 기록 · 시뮬 입력 · 맵 훑기와 심기 지도 · 값 파일을 작업 바탕에 남기고 다음 작성이 받아 온다 (도메인/게임 §3.10 「게임 배우기」 게임 파일 이어 받기)
// 2026-11-29 — 지도 줄은 서버에 남는데 그 줄이 가리키는 파일은 작성 폴더와 같이 사라져, 16117 이 16116 이 깬 둘째 맵의 이긴 시뮬 입력을 못 찾고 「시뮬불가」로 닫았다.
// 조작 도우미 이어 쓰기(authoring-learn-helpers)와 같은 작업 바탕에 둔다 — 서버는 안 바꾼다(사용자 시작 질문 승인). 자료 폴더는 자식이 쓰는 자리라 링크를 따라가지 않는다
import { chownSync, closeSync, existsSync, fchownSync, futimesSync, lstatSync, mkdirSync, openSync, readdirSync, renameSync, rmSync, utimesSync, writeSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { type 지도읽기, 지금지도 } from './authoring-game-find.js';
import { type 판기록, 대볼기록들 } from './authoring-learn-check.js';
import { 곳가르기, 대본기록들, 줄볼법 } from './authoring-learn-confirm.js';
import { 계정섞였나 } from './authoring-reverse.js';
import { 새로쓰기, 안전히읽기, 폴더인가 } from './authoring-screens-keep-io.js';

/**
 * 넘기는 폴더 — 빌드따라는 그 빌드에서 본 것이라 빌드가 같을 때만 받는다(판 기록은 깬 판 수 · 대봄의 근거 · 값 파일은 그 빌드 값 · 맵은 바뀌었을 수 있다).
 * 시뮬 입력은 AI 가 쓴 입력이라 늘 받는다 — 판 여는 검사가 입력 해시 · 엔진판 · 손을 다시 본다. 10판 기록은 작성마다 새로 센다(명세)라 안 넘긴다. 화면 사진(jpg)은 크고 검사가 안 읽어 뺀다
 */
const 종류들 = [
  { 폴더: 게임자리.조작기록, 형태: /\.json$/, 빌드따라: true },
  { 폴더: 'game-calc', 형태: /\.(json|js)$/, 빌드따라: false },
  { 폴더: 게임자리.값파일, 형태: /\.json$/, 빌드따라: true },
  { 폴더: 'game-nav', 형태: /\.json$/, 빌드따라: true },
  // 계획(TRIAL) 줄 — 서버 지도에 안 올린다. AI 가 쓴 것이라 빌드와 상관없다(AIM-F6-01)
  { 폴더: 게임자리.계획폴더, 형태: /\.json$/, 빌드따라: false },
] as const;
type 종류 = (typeof 종류들)[number];

export const 파일상한 = 2_000_000;
/** 서비스마다 — 넘으면 오래된 것(수정 시각)부터 버린다(첫 값) */
export const 전체상한 = 100_000_000;
const 접두사형태 = /^[A-Za-z0-9_-]{1,40}$/;
const 이름형태 = /^[^/\\.][^/\\]{0,200}$/;
const 빌드파일 = 'build.txt';

export interface 이어받기자리 {
  /** 작업 바탕 — 게임 파일을 다음 작성에 넘기는 자리(`판.게임바탕` · 에이전트만 쓴다) */
  바탕: string;
  접두사: string;
  자료: string;
}

const 둘곳 = (o: 이어받기자리): string => join(o.바탕, 'game-learn-files', o.접두사);
const 앞빌드 = (o: 이어받기자리): string | undefined => 안전히읽기(둘곳(o), 빌드파일, 1_000)?.trim() || undefined;
/**
 * 남겨 둔 게임 파일을 만든 빌드 이름 — fun QA 가 이 빌드로 측정한다(빌드따라 파일이 같은 빌드라야 받아진다). 모르면 undefined.
 * 접두사 검사는 다른 이어 받기 함수와 같다. 서버가 받는 빌드 이름은 100자까지라 넘으면 안 넘기고 기록만 남긴다
 */
export function 남긴빌드(o: 이어받기자리): string | undefined {
  if (!접두사형태.test(o.접두사)) return undefined;
  const 이름 = 앞빌드(o);
  if (이름 !== undefined && 이름.length > 100) {
    console.error(`[작성] 남겨 둔 게임 파일의 빌드 이름이 100자를 넘어 fun QA 빌드를 고정하지 않는다(최신 빌드로 간다): ${이름.slice(0, 40)}…`);
    return undefined;
  }
  return 이름;
}
/** 둘 다 알 때만 다르다고 본다 — 모르면 빌드 다름을 안 본다(배운 것을 PRD · 테스트로 「빌드」와 같다) */
const 빌드다름 = (앞: string | undefined, 지금: string | undefined): boolean => 앞 !== undefined && 지금 !== undefined && 앞 !== 지금;
const 이름들 = (자리: string, k: 종류): string[] => (폴더인가(자리) ? readdirSync(자리).filter((n) => 이름형태.test(n) && k.형태.test(n)).sort() : []);
const 셈글 = (셈: Map<string, number>): string[] => [...셈].filter(([, n]) => n > 0).map(([폴더, n]) => `${폴더} ${String(n)}`);

/** 수정 시각을 지켜 옮긴다 — 「이번 세션 판」을 시각으로 가르는 검사(authoring-learn 이번기록인가 · authoring-check-game-held)가 옛 판을 새 판으로 읽지 않게 */
function 시각지키기(파일: string, 원래: Date): void {
  utimesSync(파일, 원래, 원래);
}

/** 자식이 쓰는 폴더에 새 파일을 만든다 — 연 핸들로 쓰고 시각 · 주인을 바꿔 그 사이 링크로 바뀌어도 따라가지 않는다. 이미 있으면 false */
export function 새파일(파일: string, 글: string, 원래: Date, 자식: { uid: number; gid: number } | null): boolean {
  let fd: number;
  try {
    fd = openSync(파일, 'wx', 0o644);
  } catch {
    return false;
  }
  try {
    writeSync(fd, 글);
    futimesSync(fd, 원래, 원래);
    if (자식 !== null) fchownSync(fd, 자식.uid, 자식.gid);
  } finally {
    closeSync(fd);
  }
  return true;
}

/** 빌드가 바뀌어 빌드따라 폴더를 비울 때 확인 줄 근거를 옮겨 두는 자리 — 받아 오지 않고 잘라내지도 않는다 */
const 지킨곳 = 'kept';

/**
 * 확인 줄이 대조한 판 기록 · 값 파일(`<폴더>/<파일>`) — 빌드가 바뀌어도 · 상한을 넘어도 안 지운다. 확인의 근거는 사람이 따라갈 수 있는 원본이어야 한다(작성-앱-배우기.md §3.6 「지도 확인 기준」 3).
 * 자리는 판 기록 폴더가 든 곳(자료 폴더나 작업 바탕) · 지도는 지금 지도(서버 지도 + 아직 안 올린 줄)
 */
export function 지킬파일(자리: string, 지도: ReturnType<typeof 지도읽기> | null): Set<string> {
  if (지도 === null) return new Set();
  const 기록들 = 대볼기록들(자리);
  const 곳 = 곳가르기(지도.줄들);
  // ponytail: 줄마다 다른 계획(없으면 판)마다 가장 새 것 하나, 열 개까지 — 2초 기록에 늘 있는 값은 판 전부가 근거라 다 지키면 상한이 무너진다. 랜덤 문턱(10)은 채운다
  const 고름 = (들: readonly 판기록[]): 판기록[] => [...new Map([...들].reverse().map((r) => [r.값기록?.계획 ?? r.이름, r])).values()].slice(0, 근거상한);
  return new Set(지도.줄들.filter((x) => x.learned?.belief === 'CONFIRMED' && x.kind !== 'KIND').flatMap((x) => 고름(대본기록들(x.learned!.data, 기록들, 줄볼법(x, 곳)) ?? []))
    .map((r) => (r.값파일 === undefined ? `${게임자리.조작기록}/${r.이름}.json` : `${게임자리.값파일}/${r.이름.slice('값파일 '.length)}`)));
}
const 근거상한 = 10;

/** 오래된 것부터 버려 전체상한 안으로 — 확인 줄 근거는 남긴다 */
function 잘라내기(o: 이어받기자리, 상한: number, 지킬: ReadonlySet<string>): void {
  // 계획 글은 계획 줄의 하나뿐인 사본이라 안 버린다
  const 파일들 = 종류들.filter((k) => k.폴더 !== 게임자리.계획폴더).flatMap((k) => 이름들(join(둘곳(o), k.폴더), k).filter((n) => !지킬.has(`${k.폴더}/${n}`)).map((n) => {
    const 길 = join(둘곳(o), k.폴더, n);
    const 정보 = lstatSync(길);
    return { 길, 크기: 정보.size, 때: 정보.mtimeMs };
  }));
  let 합 = 파일들.reduce((a, f) => a + f.크기, 0);
  for (const f of 파일들.sort((a, b) => a.때 - b.때)) {
    if (합 <= 상한) break;
    rmSync(f.길, { force: true });
    합 -= f.크기;
  }
}

/**
 * 자료 폴더의 게임 파일을 작업 바탕에 남긴다 — 쌓아 둔다(앞 작성 것을 받아 온 자료 폴더라 지우지 않는다).
 * 빌드가 바뀌었으면 빌드따라 폴더를 이번 것으로 바꾸고, 지금 빌드를 모르는데 남긴 빌드가 있으면 빌드따라 폴더는 안 남긴다(옛 빌드 표시 아래 섞이지 않게).
 * 비밀번호가 든 파일 · 링크 · 파일상한을 넘는 것은 빼고, 크기 · 수정 시각이 같은 것은 다시 안 쓴다. 남긴 폴더마다 수를 돌려준다
 */
export function 게임파일남기기(o: 이어받기자리, 비밀: readonly string[], 빌드: string | undefined, 상한 = 전체상한): string[] {
  if (!접두사형태.test(o.접두사)) return [];
  const 셈 = new Map<string, number>();
  const 앞 = 앞빌드(o);
  const 바뀜 = 빌드다름(앞, 빌드);
  const 지도 = 지금지도(o.자료);
  // 옛 빌드 판을 근거로 단 확인 줄 — 빌드가 바뀌면 그 줄은 재확인 전이지만 근거는 남긴다
  const 옛근거 = 바뀜 ? 지킬파일(둘곳(o), 지도) : new Set<string>();
  for (const k of 종류들) {
    if (k.빌드따라 && 빌드 === undefined && 앞 !== undefined) continue;
    const 원 = join(o.자료, k.폴더);
    const 곳 = join(둘곳(o), k.폴더);
    if (k.빌드따라 && 바뀜) {
      for (const 이름 of 이름들(곳, k).filter((n) => 옛근거.has(`${k.폴더}/${n}`))) {
        // 빌드 이름은 남이 정한 글이라 폴더 이름으로 쓸 글자만 남긴다
        const 옛자리 = join(둘곳(o), 지킨곳, 앞!.replace(/[^A-Za-z0-9_-]/g, '_'), k.폴더);
        mkdirSync(옛자리, { recursive: true, mode: 0o755 });
        renameSync(join(곳, 이름), join(옛자리, 이름));
      }
      rmSync(곳, { recursive: true, force: true });
    }
    const 들 = 이름들(원, k);
    if (들.length === 0) continue;
    mkdirSync(곳, { recursive: true, mode: 0o755 });
    let n = 0;
    for (const 이름 of 들) {
      const 원정보 = lstatSync(join(원, 이름));
      const 둔정보 = lstatSync(join(곳, 이름), { throwIfNoEntry: false });
      if (둔정보?.isFile() === true && 둔정보.size === 원정보.size && 둔정보.mtimeMs === 원정보.mtimeMs) {
        n += 1;
        continue;
      }
      const 글 = 안전히읽기(원, 이름, 파일상한);
      if (글 === null || 계정섞였나([글], 비밀)) continue;
      새로쓰기(join(곳, 이름), 글);
      시각지키기(join(곳, 이름), 원정보.mtime);
      n += 1;
    }
    셈.set(k.폴더, n);
  }
  if (빌드 !== undefined && 폴더인가(둘곳(o))) 새로쓰기(join(둘곳(o), 빌드파일), 빌드);
  if (폴더인가(둘곳(o))) 잘라내기(o, 상한, 지킬파일(둘곳(o), 지도));
  return 셈글(셈);
}

/**
 * 작업 바탕에 남은 게임 파일을 자료 폴더에 받아 온다 — 자료 폴더에 없는 것만(이어받은 폴더 · 이번 작성 것이 더 새롭다). 자식이 고칠 수 있게 자식 것으로 넘긴다.
 * 학습을 시작해 빌드를 안 뒤에 부른다. 빌드가 다르면 빌드따라 폴더는 안 받는다. 받은 폴더마다 수를 돌려준다
 */
export function 게임파일가져오기(o: 이어받기자리, 빌드: string | undefined, 자식: { uid: number; gid: number } | null): string[] {
  if (!접두사형태.test(o.접두사) || !폴더인가(둘곳(o)) || !폴더인가(o.자료)) return [];
  const 바뀜 = 빌드다름(앞빌드(o), 빌드);
  const 셈 = new Map<string, number>();
  for (const k of 종류들.filter((x) => !(x.빌드따라 && 바뀜))) {
    const 원 = join(둘곳(o), k.폴더);
    const 들 = 이름들(원, k);
    if (들.length === 0) continue;
    const 곳 = join(o.자료, k.폴더);
    if (!existsSync(곳)) {
      mkdirSync(곳, { mode: 0o755 });
      if (자식 !== null) chownSync(곳, 자식.uid, 자식.gid);
    } else if (!폴더인가(곳)) continue; // 링크나 파일이 그 자리에 있다
    let n = 0;
    for (const 이름 of 들) {
      const 글 = 안전히읽기(원, 이름, 파일상한);
      if (글 !== null && 새파일(join(곳, 이름), 글, lstatSync(join(원, 이름)).mtime, 자식)) n += 1;
    }
    셈.set(k.폴더, n);
  }
  return 셈글(셈);
}
