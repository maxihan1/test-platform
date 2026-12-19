// 작성 AI 가 쓴 글(기획서 결과 파일 · 차이 목록 · 보류 사유 · 결과 요약)에 docs/WORDS.md 단어 표를 대는 검사
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 낱말표, 정본 } from '../apps/admin/src/wordTable.fixture.js';
import { 되묻기인자 } from './authoring-test-fix.js';
import { 멈춤 } from './authoring-io.js';
import { 세션번호, 흐름풀기 } from './authoring-usage.js';

type 표종류 = '화면' | '케이스';
const 표들 = new Map<표종류, ReturnType<typeof 낱말표>>();
/**
 * 화면 = §1(플랫폼이 쓰는 글 · 말끝 줄은 뺀다 — 결과 요약 · 사유는 말끝이 지시문마다 다르다),
 * 케이스 = §3(대상 앱의 동작을 적는 글 — 앱 안의 말이 그대로 들어가 §1 을 걸지 않는다 · 2026-12-01 사용자)
 */
const 표 = (종류: 표종류) => {
  let 줄 = 표들.get(종류);
  if (줄 === undefined) {
    const 글 = readFileSync(정본, 'utf8');
    줄 = 종류 === '화면' ? 낱말표(글).filter((z) => z.쓰는말 !== '~합니다') : 낱말표(글, '3. 케이스 문장 단어');
    표들.set(종류, 줄);
  }
  return 줄;
};

/** 인용 · 코드 · 경로 · 화살표 표시는 단어 검사 밖이다 — 화면 문구 · 앱 이름을 원문 그대로 옮긴 자리다. 옛 글의 꺾쇠 따옴표 인용도 뺀다 */
export function 인용빼기(글: string): string {
  return 글
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/`[^`\n]*`|"[^"\n]*"|“[^”\n]*”|\[[^\]\n]*\]|「[^」\n]*」|https?:\/\/\S+|\S*\/\S*/gu, ' ') // words-ok 옛 꺾쇠 인용도 인용으로 뺀다
    .replace(/\S+ → \S+/gu, ' ');
}

/**
 * 걸린 말 목록 — "걸린 글자" → 쓰는 말. 쓰는 말이 여럿인 줄(Pass · Fail …)은 목록 전체를 싣는다 — 첫 말만 주면 "실패" → Pass 처럼 뜻이 뒤집힌다.
 * 목록 안은 " / " 로 잇는다. 걸린 말끼리는 " · " 로 이어 붙이는 곳이 많아서다
 */
export function 걸린말(글: string, 종류: 표종류): string[] {
  const t = 인용빼기(글);
  return 표(종류).flatMap((z) => {
    const m = z.무늬.exec(t);
    if (m === null) return [];
    const 말들 = z.쓰는말.split(/ \(| — /u)[0].trim().split(' · ');
    return [`"${m[0]}" → ${말들.length === 1 ? 말들[0] : `${말들.join(' / ')} (뜻이 맞는 것 하나)`}`];
  });
}

/** 보류 사유의 고정 접두어. `판정 불가 — ` 와 뒤에 붙는 종류 이름(명세 작성.md §3.6 보류 케이스 표 · authoring-held-kinds.ts), `보류 — ` */
const 보류머리 = '판정 불가\\s*[—(]\\s*(?:버그로 보임|자료 어긋남|데이터끼리 비교)?|보류\\s*—';
const 보류접두어 = new RegExp(`^\\s*(?:${보류머리})`, 'u');

const 읽은JSON = (파일: string): unknown => {
  try {
    return existsSync(파일) ? (JSON.parse(readFileSync(파일, 'utf8')) as unknown) : null;
  } catch {
    return null; // 깨진 JSON 은 prd:ledger · 올리기가 따로 짚는다
  }
};
const 글자 = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null);
const 배열 = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null) : []);

/**
 * 자료 폴더의 기획서 결과 파일(out/prd.json) · 차이 목록(out/diffs.json)과 이번에 쓴 케이스의 보류 사유를 본다.
 * 자료 폴더는 기준 목록 파일(AUTHORING_BASE_LIST)이 있는 곳이다(authoring-run.ts). 없으면 파일 쪽은 건너뛴다
 */
export function 작성글검사(기준목록: string | undefined, 보류: readonly { tcId: string; held?: string }[]): string[] {
  const 줄: string[] = [];
  const 짚기 = (어디: string, 문장: string | null, 종류: 표종류) => {
    if (문장 === null) return;
    const 걸림 = 걸린말(문장, 종류);
    if (걸림.length > 0) 줄.push(`${어디} "${문장.slice(0, 80)}" — ${걸림.join(' · ')}`);
  };
  if (기준목록 !== undefined && 기준목록 !== '') {
    const 자료 = dirname(기준목록);
    const prd = 읽은JSON(join(자료, 'out', 'prd.json')) as Record<string, unknown> | null;
    for (const 항목 of 배열(prd?.items)) {
      const 번호 = 글자(항목.reqId) ?? '(번호 없음)';
      짚기(`prd.json ${번호} text`, 글자(항목.text), '케이스');
      const 본것 = typeof 항목.observed === 'object' && 항목.observed !== null ? (항목.observed as Record<string, unknown>) : {};
      짚기(`prd.json ${번호} observed.text`, 글자(본것.text), '케이스');
      짚기(`prd.json ${번호} observed.proposal`, 글자(본것.proposal), '케이스');
      // 확인 필요 이유는 요구사항 문장이 아니라 사람에게 묻는 플랫폼 글이라 §1 이다(명세 작성-기획서 "확인 필요 이유")
      짚기(`prd.json ${번호} checkReason`, 글자(항목.checkReason), '화면');
    }
    for (const 빼기 of 배열(prd?.notRequirements)) 짚기(`prd.json notRequirements ${글자(빼기.ref) ?? ''}`, 글자(빼기.reason), '화면');
    const 차이 = 읽은JSON(join(자료, 'out', 'diffs.json'));
    for (const d of 배열(Array.isArray(차이) ? 차이 : (차이 as Record<string, unknown> | null)?.diffs)) {
      짚기(`diffs.json ${글자(d.no) ?? ''} doc`, 글자(d.doc), '케이스');
      짚기(`diffs.json ${글자(d.no) ?? ''} screen`, 글자(d.screen), '케이스');
    }
  }
  const prd걸림 = 줄.some((x) => x.startsWith('prd.json'));
  for (const c of 보류) {
    if (c.held === undefined) continue;
    // 지침이 정한 접두어는 보류 종류를 가르는 글자라 바꾸면 분류가 틀어진다(authoring-held.ts 보류목록 · authoring-held-kinds.ts). 뒤 설명만 본다
    const 걸림 = 걸린말(c.held.replace(보류접두어, ''), '화면');
    if (걸림.length > 0) 줄.push(`${c.tcId} held "${c.held.slice(0, 80)}" — ${걸림.join(' · ')}`);
  }
  // 결과 파일을 수정하면 요구 목록 사본도 다시 만들어야 빠진 요구 검사가 같은 글을 본다(tpx-author references/prd.md §2)
  if (prd걸림) 줄.push('prd.json 을 수정했으면 `npm run prd:ledger -- <자료 폴더>` 로 요구 목록 사본을 다시 만든다');
  return 줄;
}

/** PR 본문에 싣는 결과 요약 — 올리기가 자식 출력 꼬리 40줄을 싣는다(authoring-upload.ts) */
const 요약꼬리 = (자식글: string) => 자식글.split('\n').slice(-40).join('\n');

// 프로그램이 읽는 줄 — 줄 맨 앞 이름("원장:" · "3번 돌려 보기:")과 테스트 고침 · 고친 곳 · 단계 표지 줄은 글자가 정해져 있다(tpx-author 결과 요약 · authoring-accept.ts · authoring-test-fix.ts).
// 원장 · 빠른 검사 · 돌려 보기 줄과 crawl 요약을 옮기는 역방향 줄(reverse.md §7)은 명령이 찍은 글자를 그대로 옮기는 줄이라 통째로 기계줄이다 — 단어를 바꾸면 출력과 어긋난다
const 줄이름 = /^[\s>*-]*([^:\n]{1,30}):/u;
const 기계줄 = /^[\s>*-]*(?:테스트 고침|고친 곳|\[단계\]|(?:원장|빠진 요구 검사|코드 형식 검사|케이스와 요구 목록 맞춰 보기|3번 돌려 보기|역방향):)/u;
/** 틀이 정한 말 — 보류 사유 접두어와 케이스 리뷰 줄의 칸 이름(명세 작성.md 케이스 리뷰 「보이는 곳」), API 반영의 지우기 제안(명세 API.md "바뀐 API 만 다시 작성") */
const 정해진말 = new RegExp(`${보류머리}|(?:안 )?고침 \\d+|안 고친 것|지우기 제안`, 'gu');
/** 단어를 볼 글 — 정해진 줄 이름 · 기계줄 · 틀이 정한 말은 뺀다 */
const 볼글 = (글: string) =>
  글
    .split('\n')
    .filter((줄) => !기계줄.test(줄))
    .map((줄) => 줄.replace(줄이름, '').replace(정해진말, ' '))
    .join('\n');
/** 정해진 글자 — 줄 이름 차례와 기계줄 전체. 다시 받은 요약에서 이것이 달라지면 버린다 */
const 정해진글자 = (글: string) => 글.split('\n').flatMap((줄) => (기계줄.test(줄) ? [줄.trim()] : 줄이름.exec(줄)?.[1]?.trim() ?? [])).join('\n');

/**
 * 결과 요약에 §1 "쓰지 않는 말"이 있으면 같은 세션을 한 번 이어 불러 요약만 다시 받는다(2026-12-01 사용자 — 작성 AI 글에도 단어 검사).
 * 돌려준 글은 새 결과 요약이다. 안 걸렸거나 세션이 없으면 빈 글이다.
 * 다시 받은 요약에서 줄 이름이나 기계줄이 하나라도 달라지면 버리고 빈 글을 돌려준다 — 받아들임 거부 · 테스트 고침 판정이 그 글자를 읽는다
 */
export async function 요약단어되받기(
  자식글: string,
  세션: string | undefined,
  부르기: (인자고치기: (인자: readonly string[]) => string[], 글: string) => Promise<string>,
): Promise<string> {
  if (세션 === undefined) return '';
  const 걸림 = 걸린말(볼글(요약꼬리(자식글)), '화면');
  if (걸림.length === 0) return '';
  const 글 = [
    `방금 쓴 결과 요약에 docs/WORDS.md §1 에서 쓰지 않는 말이 있다: ${걸림.join(' · ')}.`,
    '작업은 다시 하지 않는다. 같은 결과 요약을 처음부터 다시 적되 걸린 말만 화살표 오른쪽 말로 쓴다. 화면 문구 · 앱 안의 말은 " " 안에 원문 그대로 둔다. 결과 요약 말고 다른 글은 쓰지 않는다.',
    '줄 맨 앞 이름(":" 앞 글자)과 "테스트 고침" · "고친 곳" · "[단계]" 로 시작하는 줄, 명령 출력을 옮긴 "원장:" · "빠진 요구 검사:" · "코드 형식 검사:" · "케이스와 요구 목록 맞춰 보기:" · "3번 돌려 보기:" · "역방향:" 줄은 한 글자도 바꾸지 않고 그대로 옮긴다. 프로그램이 그 글자를 읽는다.',
  ].join('\n');
  const 새글 = 흐름풀기(await 부르기((인자) => 되묻기인자(인자, 세션), 글)).글;
  return 정해진글자(요약꼬리(새글)) === 정해진글자(요약꼬리(자식글)) ? 새글 : '';
}

/** 필드 이름 → 볼 표. "*" 는 이름이 정해지지 않은 필드의 기본값이고 null 은 그 필드 아래를 안 본다(키 · 번호 · 경로 · 원본 값) */
export type 글필드 = Readonly<Record<string, 표종류 | null>>;

/**
 * JSON 결과의 사람이 읽는 글 필드에서 걸린 말을 모은다. 필드 아래의 목록 · 객체도 같은 표로 본다(notes 처럼 이름이 정해지지 않은 맵).
 * 단발 AI(성능 AI 일 · PRD 초안 · 노트 · 수정 AI)와 fun QA · 배운 줄 검사가 쓴다
 */
export function 결과걸림(값: unknown, 필드: 글필드): string[] {
  const 줄: string[] = [];
  const 걷기 = (v: unknown, 종류: 표종류 | undefined, 어디: string): void => {
    if (typeof v === 'string') {
      const 걸림 = 종류 === undefined ? [] : 걸린말(v, 종류);
      if (걸림.length > 0) 줄.push(`${어디} "${v.slice(0, 80)}" — ${걸림.join(' · ')}`);
    } else if (Array.isArray(v)) v.forEach((x, i) => 걷기(x, 종류, `${어디}[${String(i)}]`));
    else if (typeof v === 'object' && v !== null) {
      for (const [k, x] of Object.entries(v)) {
        const 다음 = Object.hasOwn(필드, k) ? 필드[k] : (종류 ?? 필드['*']);
        if (다음 !== null) 걷기(x, 다음, 어디 === '' ? k : `${어디}.${k}`);
      }
    }
  };
  걷기(값, undefined, '');
  return 줄;
}

/**
 * 앱 배운 것 · 게임 지도에 적는 줄 — 대상 앱의 동작을 적는 글이라 §3 으로 본다(2026-12-01 사용자). 사람이 읽는 글(`text`)만 본다.
 * 이름(name)은 게임 · 앱 안의 이름이고 `data` 는 플레이 기록과 맞춰 보는 값이라 바꾸면 기록과 어긋난다.
 * AI 가 스스로 부르는 적기 명령이 막는다 — 적을 때마다 부르니 걸리면 그 자리에서 고쳐 다시 적는다
 */
const 배운줄필드: 글필드 = { text: '케이스', data: null };
export const 배운줄걸림 = (새: unknown): string[] => 결과걸림(새, 배운줄필드);
export const 배운줄걸림안내 = 'docs/WORDS.md §3 에서 쓰지 않는 말이 있다. 걸린 말만 화살표 오른쪽 말로 쓰고, 앱 · 게임 화면 문구 원문이면 " " 안에 둔다 —';

/** 걸린 말을 짚어 같은 내용으로 다시 내 달라는 말 — 단발 AI 에게 준다 */
export function 단어다시글(걸림: readonly string[], 무엇: string): string {
  return [
    `방금 낸 ${무엇}에 docs/WORDS.md 에서 쓰지 않는 말이 있다.`,
    ...걸림.map((x) => `- ${x}`),
    `내용과 모양은 그대로 두고 걸린 말만 화살표 오른쪽 말로 써서 ${무엇}을 다시 낸다. 대상 앱 화면의 문구 · 앱 안의 말이면 " " 안에 원문 그대로 둔다. 다른 파일 · 필드는 건드리지 않는다.`,
  ].join('\n');
}

/** 같은 세션을 잇는 인자 — 단발 자식 인자는 `-p` 로 시작한다 */
export function 이어묻기인자(인자: readonly string[], 세션: string): string[] {
  if (인자[0] !== '-p') throw new Error(`자식 인자가 -p 로 시작하지 않아 세션을 이을 자리를 모른다: ${인자.slice(0, 3).join(' ')}`);
  return ['-p', '--resume', 세션, ...인자.slice(1)];
}

/** 출력 파일을 쓰는 단발 자식(PRD 초안 · 노트 · 수정 AI) — 처음 띄운 출력 · 인자와 다시 띄우기 · 거두기 */
export interface 단발자식 {
  낸것: string;
  인자: readonly string[];
  부르기: (인자: readonly string[], 글: string) => Promise<{ 코드: number | null }>;
  거두기: () => Promise<boolean>;
}

/** 출력 파일 읽기 결과에서 몸만 — 못 읽었거나 모양이 틀리면 null */
export const 몸만 = <T extends object>(b: T | { 까닭: string } | null): T | null => (b === null || '까닭' in b ? null : (b as T));

/**
 * 단발 자식의 결과에 걸린 말이 있으면 같은 세션으로 한 번 더 묻는다. 읽기는 출력 파일을 다시 읽는다(못 읽으면 null).
 * null 을 돌려주면 다시 띄운 자식을 거두지 못한 것이다 — 살아 있는 자식이 파일을 바꿀 수 있어 올리지 않는다
 */
export async function 출력단어되묻기<T>(처음: T, 필드: 글필드, 이름: string, 자식: 단발자식, 읽기: () => T | null): Promise<T | null> {
  const 세션 = 세션번호(자식.낸것);
  let 못거둠 = false;
  const 다시 = async (걸린것: readonly string[]): Promise<T | null> => {
    if (세션 === undefined) return null;
    const 또 = await 자식.부르기(이어묻기인자(자식.인자, 세션), 단어다시글(걸린것, '출력 파일의 글'));
    못거둠 = !(await 자식.거두기());
    return 못거둠 || 멈춤.까닭 !== null || 또.코드 !== 0 ? null : 읽기();
  };
  const 몸 = await 걸리면한번더(처음, (b) => 결과걸림(b, 필드), 다시, 이름);
  return 못거둠 ? null : 몸;
}

/**
 * 걸린 말이 있으면 한 번만 다시 받는다(2026-12-01 사용자). 다시 받은 결과가 읽히고 덜 걸리면 그것을, 아니면 처음 것을 쓴다.
 * 두 번째도 걸리면 그대로 쓰고 로그에 남긴다 — 단어 때문에 작성 · 리포트가 멈추면 안 된다
 */
export async function 걸리면한번더<T>(처음: T, 걸림: (값: T) => string[], 다시: (걸린것: readonly string[]) => Promise<T | null>, 이름: string): Promise<T> {
  const 앞 = 걸림(처음);
  if (앞.length === 0) return 처음;
  console.log(`[단어] ${이름} 쓰지 않는 말 ${String(앞.length)}곳 — 한 번 다시 받는다`);
  const 뒤값 = await 다시(앞);
  if (뒤값 === null) {
    console.error(`[단어] ${이름} 다시 받지 못해 처음 글을 쓴다: ${앞.join(' / ')}`);
    return 처음;
  }
  const 뒤 = 걸림(뒤값);
  if (뒤.length > 0) console.error(`[단어] ${이름} 다시 받아도 쓰지 않는 말이 남았다: ${뒤.join(' / ')}`);
  return 뒤.length <= 앞.length ? 뒤값 : 처음;
}
