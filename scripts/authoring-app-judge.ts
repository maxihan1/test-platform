// 앱 기획서 비교 기록 대조. 기획서 항목의 따옴표 문구를 해 본 기록의 마지막 화면 글과 대조해 같음 · 다름을 도구가 정한다 (도메인/작성-앱-배우기 §3.6 "★ 앱 배우기" "기록 대조" · 2026-12-09 사용자)
// 기획서를 본 세션이 같음 · 다름을 직접 적으면 기획서 쪽으로 읽는다. 그래서 AI 는 기획서 조건대로 실행만 하고 판정은 이 도구가 한다
// 쓰는 법: npx tsx scripts/authoring-app-judge.ts <자료 폴더> <접두사>. 표 항목마다 댄 해 본 기록을 대조해 app-compare.json 의 종류 · 대조 필드를 고쳐 쓴다. 0 다 씀 · 1 표를 못 읽음 · 2 부를 수 없음
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 낱말이차례로있다 } from '../packages/kit/src/runtime/verify.js';
import { type 맞대기재료, type 맞대기항목, 맞대기재료읽기, 앱맞대기자리 } from './authoring-app-compare.js';
import { type 해본기록, 결과본기록인가, 디바이스동작인가, 앱cli줄 } from './authoring-app-try.js';
import { 새로쓰기 } from './authoring-screens-keep-io.js';

/** 도구가 표 항목에 다는 근거. 판정을 정한 기록 하나와, 다름이면 기획서 문구 · 화면 값 */
export interface 대조근거 { 기록: string; 판정: '같음' | '다름'; 화면?: { 기획서: string; 화면: string }[] }
export type 대조결과 = { 판정: '같음' | '다름'; 근거: 대조근거 } | { 판정: '확인 못 함' | '문구 없음' };

// 같은 자리는 마지막 화면에서 기획서 문구와 글자 둘씩 묶음이 이만큼 겹치는 글이다. 50% 로 하면 조건을 못 만든 기록(즐겨찾기 실행 취소 ↔ 즐겨찾기 보기)까지 다름이 돼 MDA #16272 에서 11건 중 10건이 가짜였다(2026-12-09 사용자 승인)
const 같은자리 = 0.8;
// 앱 문구 비교의 자리 표시(tpx-author prd.md)와 기획서가 쓰는 "이미지 n개" 의 n 은 아무 값과 맞는다
const 자리표시 = /%(?:\d+\$)?[sd]|\{[^{}]*\}|<[^<>]*>|(?<![A-Za-z])[nN](?=[가-힣])/g;
const 비운문구 = (글: string): string => 글.replace(자리표시, ' ');
const 따옴표 = /[“"「『]([^”"」』\n]{1,300})[”"」』]/g; // words-ok
const 화면글꼴 = /\b(?:text|desc)="((?:[^"\\]|\\.)*)"|Toast: 「([^」]*)」/g; // words-ok

// 문구 바로 뒤가 "을 누르면" · "를 입력하면" 이면 조건(누를 버튼 · 넣을 값)이지 결과가 아니다. 버튼이 화면에 있다고 "확정을 누르면 수락한다"가 같음이 되면 안 된다(MDA-REQ-332)
const 조건자리 = /^\s*(?:버튼|메뉴|탭|항목|칸)?\s*(?:을|를|에|에서)?\s*(?:누르|눌|길게|고르|골|선택|입력|켜|끄|넣)/;

/** 항목 문장의 결과 문구. 조건 자리 문구와 자리 표시만 든 문구는 뺀다. 없으면 동작 규칙이라 글자로 판정 못 한다 */
export const 기획서문구들 = (문장: string): string[] =>
  [...문장.matchAll(따옴표)].filter((m) => !조건자리.test(문장.slice(m.index + m[0].length))).map((m) => m[1]!.trim()).filter((q) => /[\p{L}\p{N}]/u.test(비운문구(q)));

const 풀기 = (글: string): string => {
  try {
    return JSON.parse(`"${글}"`) as string;
  } catch {
    return 글;
  }
};

// appium-cli 출력만 화면 글이다. 아무 셸 줄(echo · 도우미)의 출력이 화면 글로 섞이면 도구 판정이 뚫린다
const 읽은글 = (명령: 해본기록['명령']): string[] =>
  명령.filter((c) => c.코드 === 0 && 앱cli줄.test(c.줄)).flatMap((c) => [...c.출력.matchAll(화면글꼴)].map((m) => (m[1] === undefined ? m[2]! : 풀기(m[1]))));

/**
 * 마지막 디바이스 동작 뒤 appium-cli 가 읽은 화면 글(요소 글 · 설명 · 토스트)과, 그 앞의 명령 줄 · 읽은 글(조건 문구를 가린다).
 * 결과를 못 본 기록(중단 · 마지막 동작 뒤 안 읽음)은 null
 */
export function 화면글들(r: 해본기록): { 마지막: string[]; 앞: string[] } | null {
  if (!결과본기록인가(r)) return null;
  const 끝 = r.명령.map((c) => 디바이스동작인가(c.줄)).lastIndexOf(true);
  const 앞명령 = r.명령.slice(0, 끝 + 1);
  return { 마지막: 읽은글(r.명령.slice(끝 + 1)), 앞: [...앞명령.map((c) => c.줄), ...읽은글(앞명령)] };
}

export const 마지막화면글 = (r: 해본기록): string[] | null => 화면글들(r)?.마지막 ?? null;

const 쌍들 = (글: string): Map<string, number> => {
  const t = 글.replace(/[\s\p{P}]/gu, '');
  const 들 = new Map<string, number>();
  for (let i = 0; i < t.length - 1; i++) 들.set(t.slice(i, i + 2), (들.get(t.slice(i, i + 2)) ?? 0) + 1);
  return 들;
};
/** 글자 둘씩 묶음이 겹치는 비율(Dice) */
export function 닮음(가: string, 나: string): number {
  const x = 쌍들(가);
  const y = 쌍들(나);
  let 겹침 = 0;
  for (const [k, v] of x) 겹침 += Math.min(v, y.get(k) ?? 0);
  const 수 = [...x.values(), ...y.values()].reduce((a, b) => a + b, 0);
  return 수 === 0 ? 0 : (2 * 겹침) / 수;
}

/**
 * 문구마다 화면 글에서 찾는다. kit 글 비교(공통/2 "글 비교". 띄어쓰기 · 구두점만 다르면 같다)로 있으면 같음이다.
 * 마지막 화면에 없는 문구가 명령 줄이나 동작 전 화면(조건)에 있었으면 누른 버튼 · 넣은 값이라 판정에서 뺀다. 동작 뒤 사라진다.
 * 그 밖에 같은 자리(가장 닮은 글이 80% 이상)가 있으면 다름이고 그 화면 값을 남긴다. 다름 없이 대상이 하나라도 없거나 마지막 화면에서 찾은 문구가 없으면 확인 못 함
 */
export function 기록대조(문구: readonly string[], 화면: readonly string[], 조건: readonly string[] = []): { 판정: '같음' | '확인 못 함' } | { 판정: '다름'; 화면: { 기획서: string; 화면: string }[] } {
  const 다름: { 기획서: string; 화면: string }[] = [];
  let 없음 = false;
  let 찾음 = 0;
  for (const q of 문구) {
    const 빈 = 비운문구(q);
    if (화면.some((s) => 낱말이차례로있다(s, 빈))) {
      찾음 += 1;
      continue;
    }
    if (조건.some((s) => 낱말이차례로있다(s, 빈))) continue;
    const 가장 = 화면.map((s) => ({ s, d: 닮음(s, 빈) })).sort((a, b) => b.d - a.d)[0];
    if (가장 !== undefined && 가장.d >= 같은자리) 다름.push({ 기획서: q, 화면: 가장.s });
    else 없음 = true;
  }
  if (다름.length > 0) return { 판정: '다름', 화면: 다름 };
  return { 판정: 없음 || 찾음 === 0 ? '확인 못 함' : '같음' };
}

/**
 * 항목 하나를 댄 기록들로 판정한다. 시각(이름 앞 17자리)이 가장 늦은 판정 기록이 정한다.
 * 조건을 못 만든 앞 시도가 해본것에 남아도 다시 해 본 기록이 덮는다(2026-12-09 code-review)
 */
export function 항목대조(문장: string, 기록들: readonly { 이름: string; 기록: 해본기록 | null }[]): 대조결과 {
  const 문구 = 기획서문구들(문장);
  if (문구.length === 0) return { 판정: '문구 없음' };
  let 근거: 대조근거 | undefined;
  for (const { 이름, 기록 } of [...기록들].sort((a, b) => (a.이름 < b.이름 ? -1 : 1))) {
    const 글 = 기록 === null ? null : 화면글들(기록);
    if (글 === null) continue;
    const r = 기록대조(문구, 글.마지막, 글.앞);
    if (r.판정 === '다름') 근거 = { 기록: 이름, 판정: '다름', 화면: r.화면 };
    else if (r.판정 === '같음') 근거 = { 기록: 이름, 판정: '같음' };
  }
  return 근거 === undefined ? { 판정: '확인 못 함' } : { 판정: 근거.판정, 근거 };
}

/** 기획서 비교 시작 뒤의 해 본 기록만 쓴다. 배우기 때 기록은 기획서를 안 본 세션의 것이라 배운 줄로 이미 갔다 */
const 대조하기 = (x: 맞대기항목, 문장: string, r: 맞대기재료): 대조결과 =>
  항목대조(문장, x.해본것.filter((n) => r.이번.has(n)).map((n) => ({ 이름: n, 기록: r.기록읽기?.(n) ?? null })));

/** 확인 줄이 우선이다. 확인 줄로 정한 항목은 그 종류이고 기록 대조가 다름이면 다름(근거 둘). 확인 줄이 없으면 기록 대조가 정하고 못 정하면 기획서에만 */
const 둘갈래 = (x: 맞대기항목, 판: 대조결과): 맞대기항목['갈래'] =>
  x.갈래 !== '기획서에만' && x.배운줄.length > 0 ? (판.판정 === '다름' ? '다름' : x.갈래) : 판.판정 === '같음' || 판.판정 === '다름' ? 판.판정 : '기획서에만';

const 명령글 = '판정 명령(`npx tsx scripts/authoring-app-judge.ts <자료 폴더> <접두사>`)';

/** 비교 표 검사(장치 ③)가 부른다. 기록을 다시 읽어 판정하고 표의 대조 근거 · 종류와 맞는지 본다. AI 가 근거 없이 적은 같음 · 다름은 여기서 막힌다 */
export function 대조틀림(x: 맞대기항목, 문장: string, r: 맞대기재료): string[] {
  const 판 = 대조하기(x, 문장, r);
  const 근거 = '근거' in 판 ? 판.근거 : undefined;
  const 자리 = `${x.요구}(${x.갈래})`;
  if (JSON.stringify(x.대조) !== JSON.stringify(근거)) {
    if (x.대조 !== undefined) return [`${자리} — 대조 근거가 기록과 안 맞는다. ${명령글}을 다시 실행한다`];
    if (근거 !== undefined) return [`${자리} — 기록 대조로 ${근거.판정}이다. ${명령글}을 실행한다`];
  }
  const 맞는 = 둘갈래(x, 판);
  if (x.갈래 === 맞는) return [];
  if (맞는 === '기획서에만') return [`${자리} — 배운 확인 줄도 기록 대조 근거도 없다(기록 대조 ${판.판정}). 확인 줄 키를 대거나, 기획서 조건대로 실행한 해 본 기록을 대고 ${명령글}으로 정한다`];
  return [`${자리} — 기록 대조가 ${판.판정}이라 ${맞는}으로 둔다. ${명령글}이 고쳐 쓴다`];
}

export function 실행(인자: string[]): number {
  const [자료, 접두사] = 인자;
  if (자료 === undefined || 접두사 === undefined || 인자.length !== 2) {
    console.error('쓰는 법: npx tsx scripts/authoring-app-judge.ts <자료 폴더> <접두사>');
    return 2;
  }
  const r = 맞대기재료읽기(자료, 접두사);
  if (typeof r === 'string') {
    console.error(`[기록 대조] ${r}`);
    return 1;
  }
  const 문장 = new Map<string, string>([...r.지금판.map((i) => [i.reqId, i.text] as const), ...(r.결과 ?? []).flatMap((i) => [i.reqId, i.임시].filter((n): n is string => typeof n === 'string' && n !== '').map((n) => [n, i.text] as const))]);
  const 셈 = new Map<string, number>();
  const 줄들: string[] = [];
  const 항목 = r.표.항목.map((x) => {
    const 글 = 문장.get(x.요구);
    if (글 === undefined) return x;
    const 판 = 대조하기(x, 글, r);
    셈.set(판.판정, (셈.get(판.판정) ?? 0) + 1);
    const 갈래 = 둘갈래(x, 판);
    if (판.판정 === '다름') 줄들.push(`- ${x.요구} 다름: ${판.근거.화면!.map((d) => `"${d.기획서}" ↔ 화면 "${d.화면}"`).join(' · ')} (${판.근거.기록})`);
    else if (판.판정 === '확인 못 함' && 갈래 === '기획서에만') 줄들.push(`- ${x.요구} 확인 못 함: 댄 기록의 마지막 화면에 문구가 없다. 조건을 만들고 마지막에 \`find --regex "."\` 로 화면을 읽은 기록을 다시 댄다(${x.해본것.length === 0 ? '댄 기록 없음' : x.해본것.slice(0, 2).join(' · ')})`);
    const { 대조: _앞, ...나머지 } = x;
    return { ...나머지, 갈래, ...('근거' in 판 ? { 대조: 판.근거 } : {}) };
  });
  새로쓰기(join(자료, 앱맞대기자리.표), JSON.stringify({ 항목, 앱에만: r.표.앱에만 }, null, 1));
  console.log([`# 기록 대조: ${['같음', '다름', '확인 못 함', '문구 없음'].map((k) => `${k} ${String(셈.get(k) ?? 0)}`).join(' · ')}`, ...줄들.slice(0, 60), ...(줄들.length > 60 ? [`- … 외 ${String(줄들.length - 60)}건`] : [])].join('\n'));
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = 실행(process.argv.slice(2));
