// 작성 AI 가 쓴 글(기획서 결과 파일 · 차이 목록 · 보류 사유 · 결과 요약)에 docs/WORDS.md 단어 표를 대는 검사
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 낱말표, 정본 } from '../apps/admin/src/wordTable.fixture.js';
import { 되묻기인자 } from './authoring-test-fix.js';
import { 흐름풀기 } from './authoring-usage.js';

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

/** 걸린 말 목록 — "걸린 글자" → 쓰는 말 */
export function 걸린말(글: string, 종류: 표종류): string[] {
  const t = 인용빼기(글);
  return 표(종류).flatMap((z) => {
    const m = z.무늬.exec(t);
    return m === null ? [] : [`"${m[0]}" → ${z.쓰는말.split(/ \(| — /u)[0].split(' · ')[0]}`];
  });
}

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
    }
    for (const 빼기 of 배열(prd?.notRequirements)) 짚기(`prd.json notRequirements ${글자(빼기.ref) ?? ''}`, 글자(빼기.reason), '화면');
    const 차이 = 읽은JSON(join(자료, 'out', 'diffs.json'));
    for (const d of 배열(Array.isArray(차이) ? 차이 : (차이 as Record<string, unknown> | null)?.diffs)) {
      짚기(`diffs.json ${글자(d.no) ?? ''} doc`, 글자(d.doc), '케이스');
      짚기(`diffs.json ${글자(d.no) ?? ''} screen`, 글자(d.screen), '케이스');
    }
  }
  const prd걸림 = 줄.some((x) => x.startsWith('prd.json'));
  for (const c of 보류) 짚기(`${c.tcId} held`, c.held ?? null, '화면');
  // 결과 파일을 수정하면 요구 목록 사본도 다시 만들어야 빠진 요구 검사가 같은 글을 본다(tpx-author references/prd.md §2)
  if (prd걸림) 줄.push('prd.json 을 수정했으면 `npm run prd:ledger -- <자료 폴더>` 로 요구 목록 사본을 다시 만든다');
  return 줄;
}

/** PR 본문에 싣는 결과 요약 — 올리기가 자식 출력 꼬리 40줄을 싣는다(authoring-upload.ts) */
const 요약꼬리 = (자식글: string) => 자식글.split('\n').slice(-40).join('\n');

// 프로그램이 읽는 줄 — 줄 맨 앞 이름("원장:" · "3번 돌려 보기:")과 테스트 고침 · 고친 곳 · 단계 표지 줄은 글자가 정해져 있다(tpx-author 결과 요약 · authoring-accept.ts · authoring-test-fix.ts)
const 줄이름 = /^[\s>*-]*([^:\n]{1,30}):/u;
const 기계줄 = /^[\s>*-]*(?:테스트 고침|고친 곳|\[단계\])/u;
/** 단어를 볼 글 — 정해진 줄 이름과 기계줄은 뺀다 */
const 볼글 = (글: string) => 글.split('\n').filter((줄) => !기계줄.test(줄)).map((줄) => 줄.replace(줄이름, '')).join('\n');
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
    '줄 맨 앞 이름(":" 앞 글자)과 "테스트 고침" · "고친 곳" · "[단계]" 로 시작하는 줄은 한 글자도 바꾸지 않고 그대로 옮긴다. 프로그램이 그 글자를 읽는다.',
  ].join('\n');
  const 새글 = 흐름풀기(await 부르기((인자) => 되묻기인자(인자, 세션), 글)).글;
  return 정해진글자(요약꼬리(새글)) === 정해진글자(요약꼬리(자식글)) ? 새글 : '';
}
