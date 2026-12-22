// 기획서 워드 파일에서 글자가 빠진 자리(빈칸)를 문단마다 찾아 목록 파일로 두고, 그 목록으로 빈칸 문장 알림 줄과 빌드 문구 후보를 만든다 (도메인/작성-기획서 §3.6 "빈칸 문장")
// 자국 판정은 서버가 확정 문장을 변경할 때 쓰는 것과 같은 함수다(apps/admin/src/prd/blanks.ts)

import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import type { PrdItem } from '@platform/kit/types';
import { 글자그대로, 따옴표조각들, 빈칸자국들, 빈칸채움 } from '../apps/admin/src/prd/blanks.js';
import { 빈칸목록이름 } from './authoring-assets.js';
import { 경고줄 } from './authoring-design-check.js';
import { 문단글들 } from './authoring-docx.js';
import { 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';

/** 워드 자료 하나의 빈칸 목록 — `이름` 은 사람이 준 파일 이름, `문단` 은 자국이 있는 문단 글(겹 공백까지 원본 그대로) */
export interface 빈칸목록 {
  이름: string;
  문단: string[];
}

/** 번호는 받은 번호 · 임시 번호 가운데 있는 것 */
type 항목형태 = { reqId?: string; 임시?: string; text: string; basis: readonly { quote: string }[] };

const 목록상한 = 4 * 1024 * 1024;

/**
 * 워드를 글자로 변환한 직후 · 비밀번호를 가리기 전에 부른다(가리기가 이 파일도 가린다). 빈칸 자리 수를 돌려준다.
 * 자국이 없으면 파일을 안 쓴다. 이어받은 폴더의 앞 목록은 먼저 지운다 — 앞 자식이 링크를 심어 뒀을 수 있다.
 * 못 만들면 알리고 0 이다 — 알림이 없을 뿐 작성은 간다
 */
export async function 빈칸목록두기(바이트: Uint8Array, 자료: { id: number; name: string }, 폴더: string, 알린다: (글: string) => void): Promise<number> {
  const 자리 = join(폴더, 빈칸목록이름(자료.id));
  const 못함 = (사유: string) => {
    알린다(`기획서 "${자료.name}" 의 빈칸 목록을 못 만들었다(작성은 간다): ${사유}`);
    return 0;
  };
  try {
    rmSync(자리, { force: true });
    const 글들 = await 문단글들(바이트);
    if ('사유' in 글들) return 못함(글들.사유);
    const 문단 = 글들.filter((g) => 빈칸자국들(g).length > 0);
    if (문단.length > 0) 새로쓰기(자리, JSON.stringify({ 이름: 자료.name, 문단 } satisfies 빈칸목록, null, 2));
    return 문단.reduce((n, g) => n + 빈칸자국들(g).length, 0);
  } catch (e) {
    return 못함(e instanceof Error ? e.message : String(e));
  }
}

/** 자료 폴더의 빈칸 목록 전부. 모양이 틀린 파일은 건너뛴다 — 자식 폴더라 고쳐졌을 수 있다 */
export function 빈칸목록읽기(폴더: string): 빈칸목록[] {
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더).filter((n) => /^\d+\.blanks\.json$/.test(n)).sort();
  } catch {
    return [];
  }
  return 이름들.flatMap((n) => {
    try {
      const 몸 = JSON.parse(안전히읽기(폴더, n, 목록상한) ?? 'null') as Partial<빈칸목록> | null;
      return typeof 몸?.이름 === 'string' && Array.isArray(몸.문단) && 몸.문단.every((g) => typeof g === 'string') ? [{ 이름: 몸.이름, 문단: 몸.문단 }] : [];
    } catch {
      return [];
    }
  });
}

const 맨글 = (글: string) => 글.replace(/\s+/g, '');

/** 자국 앞뒤 다섯 글자씩(띄어쓰기 뺀 것). 네 글자보다 짧으면 흔한 글에도 맞아 안 쓴다 */
const 둘레들 = (문단: string) =>
  빈칸자국들(문단)
    .map((x) => 맨글(문단.slice(0, x.시작)).slice(-5) + 맨글(문단.slice(x.끝)).slice(0, 5))
    .filter((d) => d.length >= 4);

/** 빈칸 자리를 옮긴 항목 번호 — 항목 문장이나 근거 인용이 자국 둘레 글을 품는다. 글자본(pandoc)은 겹 공백을 접지만 둘레는 띄어쓰기를 빼고 보므로 맞는다 */
export function 빈칸항목들(항목들: readonly 항목형태[], 문단: readonly string[]): string[] {
  const 둘레 = 문단.flatMap(둘레들);
  return 항목들.flatMap((i) => {
    const 번호 = i.reqId ?? i.임시;
    const 맞음 = [i.text, ...i.basis.map((b) => b.quote)].some((글) => 둘레.some((d) => 맨글(글).includes(d)));
    return 맞음 && 번호 !== undefined ? [번호] : [];
  });
}

// 빈칸 후보 찾기라 띄어쓰기와 문장 부호를 다 빼고 넓게 본다. kit 글 비교(공통/2-명세선언 §4 "글 비교")는 이보다 좁다
const 맞춤글 = (글: string) => 글.replace(/[\s\p{P}]/gu, '');

/**
 * 빌드 문구 표에서 따옴표 안 빈칸을 채운 문구 — 빈칸 자리에만 글자가 더 있고 나머지 글자가 같다. 짧은 따옴표(네 글자 미만)는 잡음이 많아 안 찾는다.
 * 사람이 기획서를 채울 때 보는 후보다. 케이스의 기대 결과로 쓰지 않는다
 */
export function 빈칸후보들(글: string, 문구: readonly string[], 상한 = 3): string[] {
  const 후보 = new Set<string>();
  for (const 조각 of 따옴표조각들(글).map((c) => c.map(맞춤글))) {
    if (조각.join('').length < 4) continue;
    const 형태 = new RegExp(`^${조각.map(글자그대로).join('.+')}$`, 'su');
    for (const s of 문구.filter((s) => 형태.test(맞춤글(s))).sort((a, b) => a.length - b.length).slice(0, 상한)) 후보.add(s);
  }
  return [...후보].slice(0, 상한);
}

/** 앱 문구 표(앱문구파일 · authoring-apk-strings) 줄들. 없으면 빈 것 — 앱 옮기기에서만 받는다 */
export function 앱문구읽기(폴더: string): string[] {
  return (안전히읽기(폴더, 'app-strings.txt', 목록상한) ?? '').split('\n').filter((s) => s !== '');
}

const 번호줄 = (번호: readonly string[]) => (번호.length === 0 ? '' : `: ${번호.slice(0, 10).join(' · ')}${번호.length > 10 ? ' …' : ''}`);

/**
 * PR 본문 머리의 빈칸 알림 — 파일마다 한 줄(자리 수 · 그 문단을 근거로 단 요구사항), 사람이 확정한 빈칸 문장, 빌드 문구 후보.
 * `항목들` 은 올린 뒤 저장된 버전이다(받은 번호 · byPerson). 막지 않는다 — 작성은 문장 그대로 확정하고 빈칸 앞뒤만 확인한다
 */
export function 빈칸알림줄들(목록들: readonly 빈칸목록[], 항목들: readonly (항목형태 & { byPerson?: true })[], 문구: readonly string[]): string[] {
  const 파일줄 = 목록들.map((m) => {
    const 곳 = m.문단.reduce((n, g) => n + 빈칸자국들(g).length, 0);
    const 번호 = 빈칸항목들(항목들, m.문단);
    return `⚠️ 기획서 빈칸 의심 ${String(곳)}곳 "${m.이름}" — 그 문단을 근거로 단 요구사항 ${String(번호.length)}${번호줄(번호)}`;
  });
  const 사람것 = 항목들.filter((i) => i.byPerson === true && 빈칸자국들(i.text).length > 0).flatMap((i) => (i.reqId === undefined ? [] : [i.reqId]));
  const 후보 = 문구.length === 0 ? [] : 항목들.flatMap((i) => 빈칸후보들(i.text, 문구).map((s) => `${i.reqId ?? i.임시 ?? '새 항목'} "${s}"`));
  return [
    ...파일줄,
    ...경고줄('사람이 확정한 빈칸 문장(빈칸을 채운 기획서를 업로드하면 문서 문장으로 변경된다)', 사람것, 10),
    ...경고줄('빈칸에 들어갈 빌드 문구 후보', 후보, 10),
  ];
}

/** 자식의 prd:ledger 가 찍는 빈칸 문장 안내. 막지 않는다 */
export function 빈칸안내줄들(목록들: readonly 빈칸목록[], 항목들: readonly 항목형태[]): string[] {
  const 번호 = [...new Set(목록들.flatMap((m) => 빈칸항목들(항목들, m.문단)))];
  if (번호.length === 0) return [];
  return [`⚠️ 빈칸 문장 ${String(번호.length)}건(막지 않는다) — 문장은 문서 그대로 두고 확정으로 적는다. 케이스는 빈칸 앞뒤 글자만 확인한다${번호줄(번호)}`];
}

/**
 * 서버가 빈칸만 채운 문서 문장으로 변경한 사람 확정 문장. 업로드 앞 버전에서 사람 것이고, 저장된 버전에서 사람 표시가 빠졌고, 빈칸만 채운 문장이다.
 * 사람이 친 두 칸 공백도 빈칸으로 보여 사람 문장이 변경될 수 있어서 PR 헤더에 번호를 보인다 (도메인/작성-기획서 §3.6 "빈칸 문장")
 */
export function 채운사람문장줄(앞것들: readonly PrdItem[], 저장것들: readonly PrdItem[]): string[] {
  const 저장 = new Map(저장것들.map((x) => [x.reqId, x]));
  const 번호 = 앞것들.filter((x) => {
    const 뒤 = 저장.get(x.reqId);
    return x.byPerson === true && 뒤 !== undefined && 뒤.byPerson !== true && 빈칸채움(x.text, 뒤.text);
  });
  return 경고줄('빈칸을 채운 문서 문장으로 변경한 사람 확정 문장', 번호.map((x) => x.reqId), 10);
}
