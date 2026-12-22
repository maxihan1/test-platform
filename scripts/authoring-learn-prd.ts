// 배운 것을 PRD 로 옮기기 — 지도의 배운 줄을 세 종류(확인 필요 · 판정 요청 · 지도에만)로 가르고, 자식이 적은 옮김 표(game-prd.json)를 표준 기획서 결과와 맞춰 본다 (도메인/게임 §3.10 「배운 것을 PRD · 테스트로」)
// 쓰는 법: npx tsx scripts/authoring-learn-prd.ts <자료 폴더> <접두사> [화면만] — 폰 없이 파일만 읽는다. 0 다 맞음 · 1 고칠 것 있음(화면만이면 빠진 줄도) · 2 부를 수 없음
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { PrdItem } from '@platform/kit/types';

import { 형태, 믿음, 요소종류 } from '../apps/admin/src/prd/gameKinds.js';
import { 본문상한 } from '../apps/admin/src/prd/rules.js';
import { 게임자리, 요소상한 } from './authoring-game.js';
import { type 지도줄, 근거들, 받는이유, 배움떼기, 안옮길종류, 지금지도 } from './authoring-game-find.js';
import { type 판기록, 대볼기록들, 랜덤형태 } from './authoring-learn-check.js';
import { 곳가르기, 대봄결과, 대봄적은값, 줄볼법 } from './authoring-learn-confirm.js';
import { type 지도, 자름 } from './authoring-learn-map.js';
import { type 옮긴항목, 옮긴것읽기 } from './authoring-prd.js';
import { 두표묶음, 여러대상 } from './authoring-learn-prd-row.js';
import { type 옮김표, 글에있나, 끝수, 옮김읽기 } from './authoring-learn-prd-table.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 2026-11-25 사용자가 정한 첫 값(계획 B-3) — 실측(GAME-F6-05)에서 고친다 */
const 고정최소 = 2;
const 랜덤최소 = 10;
// 「1~3웨이브에서」는 잰 조건이다
const 확률숫자 = /\d+(?:\.\d+)?\s*(?:%|퍼센트)|\d+(?:\.\d+)?\s*[~∼～〜]\s*\d+(?:\.\d+)?(?!\d|\.\d|\s*(?:웨이브|스테이지|라운드|단계|레벨|챕터|층|판|장))|\d+\s*분의\s*\d+/g;
const 숫자들 = (글: string): string[] => [...글.matchAll(확률숫자)].map((m) => m[0].replace(/\s+/g, '').replace(/[∼～〜]/g, '~').replace('퍼센트', '%'));

/** 확인 필요 항목으로 옮긴다 · 게임 글과 잰 값이 달라 판정 요청 카드 · 버그 후보(ODD)라 판정 요청 카드(기대값이 되지 않는다) · 지도에만 */
export type 가름 = { 종류: '확인' | '판정' | '버그' } | { 종류: '지도'; 이유: string };

/** 확인 줄 대봄이 지금 판 기록과 안 맞음 — 새 판이 앞 확인과 어긋났거나(모순) 확인 기준에 못 미친다. 정리할 줄에 다시 든다 */
export const 대봄틀림 = '대봄이 지금 판 기록과 안 맞음';

/** 정리할줄(authoring-learn-left)이 다시 내미는 지도에만 이유 — 안 받는 안옮김 이유 · 빌드 데이터 근거 */
export const 안받은안옮김 = '안옮김 이유를 안 받음(판 기록이 없거나 곳이 닫혔으면 그 맵에서 CLI 로 다시 읽는다)';
export const 빌드근거 = '빌드 데이터 근거 — CLI 로 펼친 값 파일 · 판 기록으로 다시 읽어 바꾼다';
// 「빌드 데이터」 · 「빌드 UnitTypeData …」처럼 빌드 zip 에서 꺼낸 타입 · 칸(가운데 대문자나 _ 가 든 이름)을 적은 글. 「빌드 2.1.3」 · 「빌드 Release」 같은 빌드 이름은 안 걸린다
const 빌드글 = /빌드\s*데이터|빌드\s+[A-Z][a-z0-9]*[A-Z_][A-Za-z0-9_]*/;
/** 줄 글이나 data(대봄 말고)가 빌드 데이터 값을 근거로 적었나 — 맞은 값을 곁들여 적은 것도 PRD 근거로 새어 가 막는다(2026-11-29 사용자 「빌드 데이터가 아니라 cli 로 확인한 데이터!!」) */
export const 빌드근거인가 = (l: NonNullable<지도줄['learned']>): boolean => {
  // 대봄 · 이유 글(안옮김 · 안옮김칸 · 안펼침 · 못만듦) · fun QA 가 값을 수정한 기록(정정)은 근거가 아니다
  const 나머지 = { ...객체(l.data) };
  for (const k of ['대봄', '안옮김', '안옮김칸', '안펼침', '못만듦', '정정']) delete 나머지[k];
  return 빌드글.test(l.text) || 빌드글.test(JSON.stringify(나머지));
};

const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 한칸 = (글: string): string => 글.replace(/\s+/g, ' ').trim();
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** fun QA 측정이 계산해 수정한 값(식이 있는 data.정정)이 글에 든 줄 — 게임에서 읽은 값이 아니라 테스트 기대 결과가 될 수 없고, data 에는 이전 값이 남아 있어 옮기면 이전 값을 문장에 적게 된다(결정 49). 다시 읽어 바꿀 값이 아니라서 정리할 줄로도 안 내민다 */
const 계산한값 = 'fun QA 측정이 계산해 수정한 값이 든 줄 — PRD 로 옮기지 않는다';
const 계산한값인가 = (l: NonNullable<지도줄['learned']>): boolean => [객체(l.data).정정 ?? []].flat().map(객체).some((c) => 글인가(c.식) && 글에있나(l.text, 끝수(String(c.뒤))));

/** 대봄이 값 파일 칸을 가리키는 줄 — fun QA 영역을 달아도 기능 쪽으로 가른다 */
const 값파일줄인가 = (x: 지도줄): boolean => JSON.stringify(객체(객체(x.learned?.data).대봄)).includes('"값파일"');
/** fun QA 줄(data.영역 funqa) — fun QA 작성 세션이 정한 지표 줄과 옛 게임 배우기가 단 줄. PRD 로 가르지 않는다. 값 파일 줄은 뺀다(결정 42) */
export const funqa줄인가 = (x: 지도줄): boolean => 객체(x.learned?.data).영역 === 'funqa' && !값파일줄인가(x);

/** 배운 줄에 옮겨 둔 게임 글 원문(`data.글` — 한 문장이나 여럿) */
const 게임글들 = (x: 지도줄): string[] => [객체(x.learned?.data).글].flat().filter(글인가).map(한칸);
/** 게임 글과 다르게 잰 것(`data.글다름` — 무엇을 했고 무엇이 나왔나) */
const 글다름 = (x: 지도줄): string | null => {
  const v = 객체(x.learned?.data).글다름;
  return 글인가(v) ? 한칸(v) : null;
};

/** 에이전트가 배운 값에 남긴 요구 번호 — 서버 근거와 달리 요구를 지워도 남는다(authoring-learn-io 번호달기) */
const 남긴번호 = (x: 지도줄): string[] => [객체(x.learned?.data).요구].flat().filter(글인가);

/**
 * 배운 줄 하나의 종류. 요구가 될 수 없는 줄이면 null. 있는번호 = 지금 표준 기획서의 번호(모르면 안 본다) ·
 * 판수 = 대봄이 판 기록 전부에서 맞은 본 횟수(authoring-learn-check 대봄판수) · 글이면 대봄이 안 맞은 이유
 */
export function 가르기(x: 지도줄, 빌드?: string, 있는번호?: ReadonlySet<string>, 판수?: number | string | null): 가름 | null {
  const l = x.learned;
  const 지도에만 = (이유: string): 가름 => ({ 종류: '지도', 이유 });
  // 버그 후보는 요구가 될 수 없는 종류지만 판정 요청 카드로 간다 — 사람이 고르기 전에는 기대값이 되지 않는다(작성-앱-배우기.md §3.6 「지도 확인 기준」 5)
  const 버그 = x.kind === 'ODD';
  if (l === null || (안옮길종류.has(x.kind) && !버그) || (버그 && l.belief === 'OVERTURNED') || x.key.endsWith(':없음')) return null;
  // fun QA 영역 줄은 PRD 가 아니라 fun QA 리포트가 읽는다 — 지도에만 줄(정리할 줄 · 지도에만 목록)로도 안 잡히게 null
  if (funqa줄인가(x)) return null;
  const 안옮긴이유 = 객체(l.data).안옮김;
  if (글인가(안옮긴이유)) return 지도에만(받는이유(안옮긴이유) ? `안 옮기기로 함 — ${안옮긴이유}` : `${안받은안옮김} — ${안옮긴이유}`);
  // 사람이 뺀 요구를 다시 올리지 않는다
  const 뺀 = 남긴번호(x);
  if (있는번호 !== undefined && 뺀.length > 0 && 근거들(x).length === 0 && !뺀.some((n) => 있는번호.has(n))) return 지도에만(`PRD 에서 뺀 요구 ${뺀.join(' · ')}`);
  if (버그) {
    // 버그 후보는 같은 조건으로 다시 해서 또 나온 것만 적는다 — 추측은 아직 후보가 아니다
    if (l.belief === 'GUESS' || l.belief === undefined) return 지도에만(믿음.GUESS);
    if (l.marks?.includes('CHEAT') === true) return 지도에만('치트로 봄');
    if (l.marks?.includes('HUMAN') === true) return 지도에만('사람이 바로잡음 — 서비스 가이드를 따른다');
    return 빌드 !== undefined && l.build !== undefined && l.build !== 빌드 ? 지도에만(`빌드 ${l.build} 에서 봄 — 재확인 전`) : { 종류: '버그' };
  }
  if (l.belief !== 'CONFIRMED' && l.belief !== 'GAME_TEXT') return 지도에만(믿음[l.belief ?? 'GUESS']);
  if (l.marks?.includes('CHEAT') === true) return 지도에만('치트로 봄');
  if (l.marks?.includes('HUMAN') === true) return 지도에만('사람이 바로잡음 — 서비스 가이드를 따른다');
  if (빌드근거인가(l)) return 지도에만(빌드근거);
  if (빌드 !== undefined && l.build !== undefined && l.build !== 빌드) return 지도에만(`빌드 ${l.build} 에서 봄 — 재확인 전`);
  const 다름 = 글다름(x);
  if (l.belief === 'GAME_TEXT') return 다름 === null ? { 종류: '확인' } : 지도에만('게임 글과 다르다고 적었지만 확인이 아님');
  if (l.data === undefined || l.build === undefined) return 지도에만('확인인데 잰 값이나 빌드가 없음');
  if (l.shape === 'UNKNOWN') return 지도에만('값의 형태를 모름');
  if (typeof 판수 === 'string') return 지도에만(`${대봄틀림} — ${판수}`);
  if (계산한값인가(l)) return 지도에만(계산한값);
  const 랜덤 = 랜덤형태.has(l.shape ?? '');
  // 씨앗을 고정하고 본 것은 분포의 근거가 아니다
  if (랜덤 && l.marks?.includes('SEED') === true) return 지도에만('씨앗을 고정하고 봄');
  // 대봄이 판 기록 전부에서 맞으면 그 판 수만큼 본 것이다 — AI 가 seen 을 손으로 안 올려 16116 확인 줄이 횟수에 걸렸다
  // 판 기록을 주면(가른줄들) 본 횟수는 대봄이 센 수뿐이다 — AI 가 적은 seen 은 같은 조건을 다시 본 것까지 센다
  const 본 = 판수 === undefined || 판수 === null ? (l.seen ?? 0) : 판수;
  if (본 < (랜덤 ? 랜덤최소 : 고정최소)) return 지도에만(`${본}번 봄 — ${랜덤 ? `랜덤은 ${랜덤최소}번` : `${고정최소}번`}부터`);
  if (다름 === null) return { 종류: '확인' };
  return 게임글들(x).length === 0 ? 지도에만('게임 글과 다르다고 적었지만 게임 글 원문(data.글)이 없음') : { 종류: '판정' };
}

/** 이미 PRD 에 이은 줄 — 요구 번호가 달렸거나 기획서 값이 있다. 게임이 만든 종류는 서버가 근거를 안 받아 남긴 번호로 본다(뺀 요구는 가르기가 먼저 거른다) */
const 이었나 = (x: 지도줄): boolean => 근거들(x).length > 0 || 배움떼기(x.line).앞.includes(' · 기획서 ') || (!Object.hasOwn(요소종류, x.kind) && 남긴번호(x).length > 0);

type 가른줄 = { 줄: 지도줄; 가름: 가름 };
/** 기록들 — 자료 폴더의 판 기록(주면 확인 줄의 대봄을 대조한 판 수로 본 횟수를 채운다) */
export function 가른줄들(지금: 지도, 빌드?: string, 있는번호?: ReadonlySet<string>, 기록들?: readonly 판기록[]): 가른줄[] {
  const 곳 = 곳가르기(지금.줄들);
  const 치트뺌 = 기록들?.filter((r) => r.치트 !== true);
  return 지금.줄들.flatMap((줄) => {
    const 결과 = 치트뺌 === undefined || 줄.learned?.belief !== 'CONFIRMED' ? null : 대봄결과(줄.learned.data, 치트뺌, 줄볼법(줄, 곳));
    const 판수 = 결과 === null ? null : '걸림' in 결과 ? 결과.걸림[0]! : 결과.판수;
    const 가름 = 가르기(줄, 빌드, 있는번호, 판수);
    return 가름 === null ? [] : [{ 줄, 가름 }];
  });
}

/** PRD 에 아직 안 이었고 옮김 표에도 없는 줄 — 확인 · 판정 · 버그 후보 종류만 */
export const 빠진줄들 = (들: readonly 가른줄[], 표: 옮김표): 지도줄[] =>
  들.flatMap(({ 줄, 가름 }) => (가름.종류 === '지도' || 이었나(줄) || 표.옮김.has(줄.key) || 표.안옮김.has(줄.key) ? [] : [줄]));

const 화면뿐 = (i: Pick<옮긴항목, 'basis'>): boolean => i.basis.every((b) => b.from === '화면');

/** 번호(받은 번호 · 임시 번호) → 항목. 이번 결과가 지금 판을 덮는다 */
const 항목들 = (결과: readonly 옮긴항목[], 지금판: readonly PrdItem[]): Map<string, 옮긴항목> =>
  new Map<string, 옮긴항목>([...지금판.map((i) => [i.reqId, i] as const), ...결과.flatMap((i) => [i.reqId, i.임시].flatMap((n) => (n === undefined ? [] : [[n, i] as const])))]);

/** 옮김 표가 결과 항목과 맞나 — 틀린 이유들 */
export function 옮김검사(들: readonly 가른줄[], 표: 옮김표, 결과: readonly 옮긴항목[], 지금판: readonly PrdItem[]): string[] {
  const 틀림 = 표.틀림 === null ? [] : [표.틀림];
  const 이번 = new Map(결과.flatMap((i) => [i.reqId, i.임시].flatMap((n) => (n === undefined ? [] : [[n, i] as const]))));
  const 있던 = new Set(지금판.map((i) => i.reqId));
  const 모두 = 항목들(결과, 지금판);
  const 가른 = new Map(들.map((x) => [x.줄.key, x]));
  const 항목줄 = new Map<string, 가른줄[]>();
  for (const [열쇠, 번호들] of 표.옮김) {
    const x = 가른.get(열쇠);
    if (x === undefined) {
      틀림.push(`${열쇠} — 지도에 없거나 요구가 될 수 없는 줄이다`);
      continue;
    }
    for (const 번호 of 번호들) {
      const 항목 = 모두.get(번호);
      if (항목 === undefined) {
        틀림.push(`${열쇠} — 표준 기획서에 없는 번호다(${번호})`);
        continue;
      }
      if (x.가름.종류 === '지도' && 화면뿐(항목)) 틀림.push(`${열쇠} — 지도에만 두는 줄을 ${번호} 로 옮겼다(${x.가름.이유})`);
      항목줄.set(번호, [...(항목줄.get(번호) ?? []), x]);
    }
  }
  for (const [번호, 줄들] of 항목줄) {
    const 항목 = 모두.get(번호)!;
    const 여럿 = 화면뿐(항목) ? 여러대상(번호, 항목.text, 줄들.map((x) => x.줄.learned?.data)) : null;
    if (여럿 !== null) 틀림.push(여럿);
    const 판정들 = 줄들.filter((x) => x.가름.종류 === '판정');
    const 버그들 = 줄들.filter((x) => x.가름.종류 === '버그');
    if (버그들.length > 0 && 항목.status !== 'NEEDS_CHECK') 틀림.push(`${번호} — 버그 후보(${버그들.map((x) => x.줄.key).join(' · ')})는 확인 필요 항목으로만 옮긴다(사람이 고르기 전에는 기대값이 아니다)`);
    if (항목.status === 'NEEDS_CHECK') {
      if (판정들.length > 0 && 항목.observed === undefined) 틀림.push(`${번호} — 게임 글과 잰 값이 다른 줄(${판정들.map((x) => x.줄.key).join(' · ')})인데 observed 가 없다`);
      if (버그들.length > 0 && 항목.observed === undefined) 틀림.push(`${번호} — 버그 후보(${버그들.map((x) => x.줄.key).join(' · ')})는 본 동작을 observed 로 단다`);
      // 다 달면 기획서도 없는데 전부 판정 요청 카드가 된다. 이미 있던 항목은 새 빌드에서 값이 바뀐 것일 수 있다
      if (이번.has(번호) && !있던.has(번호) && 화면뿐(항목) && 판정들.length + 버그들.length === 0 && 항목.observed !== undefined) 틀림.push(`${번호} — observed 는 게임 글과 잰 값이 다르거나 버그 후보일 때만 단다`);
    }
    if (!이번.has(번호) || !화면뿐(항목)) continue;
    const 근거글 = 항목.basis.map((b) => 한칸(b.quote));
    for (const { 줄 } of 판정들) if (!게임글들(줄).some((g) => 근거글.some((q) => q.includes(g)))) 틀림.push(`${번호} — 근거에 게임 글 「${자름(게임글들(줄)[0]!, 60)}」 이 그대로 없다`);
    const 랜덤줄 = 줄들.filter((x) => 랜덤형태.has(x.줄.learned?.shape ?? ''));
    if (랜덤줄.length === 0) continue;
    // 게임 글이 말한 확률은 그 글의 값이다 — 본 비율 · 범위만 막는다
    const 글숫자 = new Set(랜덤줄.flatMap((x) => 게임글들(x.줄).flatMap(숫자들)));
    const 숫자 = 숫자들(항목.text).filter((s) => !글숫자.has(s));
    if (숫자.length > 0) 틀림.push(`${번호} — 랜덤 줄(${랜덤줄.map((x) => x.줄.key).join(' · ')})의 본 비율 · 범위를 문장에 적었다(${숫자.join(' · ')}). 문장은 「가끔 ~한다」로 쓰고 표본은 근거에 적는다`);
  }
  // 지도 → 요구 비교 — 확인 줄 대봄의 값 · 조건이 요구 문장에 없으면 요구가 지도보다 넓거나 다르다(2026-11-30 CGP REQ-022 「웨이브 중에만」 빠짐 외 6건)
  for (const [열쇠, 번호들] of 표.옮김) {
    const x = 가른.get(열쇠);
    const 새항목 = 번호들.filter((n) => 이번.has(n)).map((n) => 모두.get(n)!);
    if (x === undefined || x.가름.종류 !== '확인' || 새항목.length === 0 || 랜덤형태.has(x.줄.learned?.shape ?? '')) continue;
    // 대상 표 항목은 값이 길면 근거 quote 에 싣는다(prd-game.md) — 문장 · 인용 어디든 있으면 된다
    const 빠진 = 대봄적은값(x.줄.learned?.data).filter((v) => !새항목.some((i) => [i.text, ...i.basis.map((b) => b.quote)].some((글) => 글에있나(글, v))));
    if (빠진.length > 0) 틀림.push(`${새항목.map((i) => i.reqId ?? i.임시).join(' · ')} — 확인 줄 ${열쇠} 의 값 · 조건(${빠진.map((v) => JSON.stringify(v)).join(' · ')})이 요구 문장에 없다. 지도의 숫자 · 조건 단어를 그대로 옮긴다`);
  }
  return 틀림;
}

/** 에이전트가 남긴 지금 빌드 이름 — 모르면 undefined(빌드 다름을 안 본다) */
export const 지금빌드 = (자료: string): string | undefined => 안전히읽기(자료, 게임자리.빌드, 1_000)?.trim() || undefined;
const 표읽기 = (자료: string): 옮김표 => 옮김읽기(안전히읽기(자료, 게임자리.옮김, 요소상한));

const JSON읽기 = (글: string | null): unknown => {
  try {
    return JSON.parse(글 ?? 'null') as unknown;
  } catch {
    return null;
  }
};
/** 에이전트가 둔 지금 판의 항목 — 못 읽으면 null(뺀 요구를 안 가린다) */
function 지금판항목(자료: string): PrdItem[] | null {
  const 들 = 객체(JSON읽기(안전히읽기(자료, 'prd-current.json', 본문상한 * 2))).items;
  return Array.isArray(들) ? (들 as PrdItem[]) : null;
}
/** 자식이 쓴 결과 항목 — 없거나 깨졌으면 빈 목록(번호가 없다고 짚인다) */
function 결과항목(자료: string, 접두사: string): 옮긴항목[] {
  const 옮긴 = 옮긴것읽기(JSON읽기(안전히읽기(join(자료, 'out'), 'prd.json', 본문상한)), 접두사);
  return 'items' in 옮긴 ? 옮긴.items : [];
}
export const 있는번호들 = (자료: string, 결과: readonly 옮긴항목[]): Set<string> | undefined => {
  const 판 = 지금판항목(자료);
  return 판 === null ? undefined : new Set([...판.map((i) => i.reqId), ...결과.flatMap((i) => (i.reqId === undefined ? [] : [i.reqId]))]);
};

/** 화면만이 아무것도 안 썼을 때 남은 쓸 것 — 표에 「옮김」으로 적었어도 결과 파일이 없으면 안 옮긴 것이다. 지도를 못 읽으면 빈 목록(옮길 재료가 없다) */
export function 안옮긴열쇠(자료: string): string[] {
  const 지금 = 지금지도(자료);
  return 지금 === null ? [] : 빠진줄들(가른줄들(지금, 지금빌드(자료), 있는번호들(자료, []), 대볼기록들(자료)), { ...표읽기(자료), 옮김: new Map() }).map((x) => x.key);
}

/** 자료 폴더를 읽어 다 본다 — 자식이 부르는 명령과 탐색 체크포인트가 같은 손을 쓴다. 지도가 없으면 null */
export function 옮김보기(자료: string, 접두사: string): { 지금: 지도; 들: 가른줄[]; 빠짐: 지도줄[]; 틀림: string[]; 경고: string[] } | null {
  const 지금 = 지금지도(자료);
  if (지금 === null) return null;
  const 결과 = 결과항목(자료, 접두사);
  const 들 = 가른줄들(지금, 지금빌드(자료), 있는번호들(자료, 결과), 대볼기록들(자료));
  const 표 = 표읽기(자료);
  const 경고 = 결과.filter(화면뿐).flatMap((i) => 두표묶음(i.reqId ?? i.임시 ?? '?', i.text) ?? []);
  return { 지금, 들, 빠짐: 빠진줄들(들, 표), 틀림: 옮김검사(들, 표, 결과, 지금판항목(자료) ?? []), 경고 };
}

/** 배운 줄에 달 번호 — 옮김 표에서 표준 기획서에 있는 번호만, 지도에만 둘 줄을 화면 항목에 이은 것은 빼고 (authoring-learn-io 번호달기) */
export function 이을번호(자료: string, 접두사: string, 지금: 지도, 표: 옮김표): Map<string, string[]> {
  const 결과 = 결과항목(자료, 접두사);
  const 모두 = 항목들(결과, 지금판항목(자료) ?? []);
  const 가른 = new Map(가른줄들(지금, 지금빌드(자료), 있는번호들(자료, 결과), 대볼기록들(자료)).map((x) => [x.줄.key, x.가름]));
  return new Map([...표.옮김].map(([열쇠, 번호들]) => [열쇠, 번호들.filter((n) => {
    const 항목 = 모두.get(n);
    const 가름 = 가른.get(열쇠);
    return 항목 !== undefined && 가름 !== undefined && !(가름.종류 === '지도' && 화면뿐(항목));
  })]));
}

/** 화면만 작성의 탐색 체크포인트가 더 보는 것 — 배운 줄이 빠짐없이 PRD 로 갔나. 비면 지났다 */
export function 화면만못옮김(자료: string, 접두사: string): string[] {
  const r = 옮김보기(자료, 접두사);
  if (r === null) return [];
  return [...r.틀림, ...(r.빠짐.length === 0 ? [] : [`배운 줄 ${r.빠짐.length}개를 PRD 로 안 옮겼다 — ${r.빠짐.slice(0, 10).map((x) => x.key).join(' · ')}${r.빠짐.length > 10 ? ` 외 ${r.빠짐.length - 10}개` : ''}`])];
}

const 줄글 = ({ 줄, 가름 }: 가른줄): string => {
  const l = 줄.learned!;
  const 랜덤 = 랜덤형태.has(l.shape ?? '') ? ` · 랜덤(${형태[l.shape!]} — 숫자는 문장에 안 적는다)` : '';
  const 다름 = 가름.종류 === '판정' ? ` · 게임 글 「${게임글들(줄)[0]!}」 ↔ 잰 값 「${글다름(줄)!}」 — observed 를 단다` : 가름.종류 === '버그' ? ' · 버그 후보 — 확인 필요 항목에 본 동작을 observed 로 단다(기대값이 아니다)' : '';
  return `- ${줄.key} · ${줄.name} — ${자름(l.text, 160)}${랜덤}${다름}`;
};

/** 시스템 줄마다 묶는다 — 그 시스템 줄이나 이 줄이 서로를 관련 열쇠로 가리킨다 */
function 묶음글(들: readonly 가른줄[], 지금: 지도): string[] {
  const 시스템 = 지금.줄들.filter((x) => x.kind === 'SYSTEM' && x.learned !== null && x.key !== 'system:없음');
  const 묶음 = ({ 줄 }: 가른줄): string => 시스템.find((s) => s.learned!.related?.includes(줄.key) === true || 줄.learned!.related?.includes(s.key) === true)?.name ?? '시스템 줄이 없음';
  return [...new Set(들.map(묶음))].flatMap((이름) => [`## ${이름}`, ...들.filter((x) => 묶음(x) === 이름).map(줄글)]);
}

export function 실행(인자: string[]): number {
  const [자료, 접두사, 종류] = 인자;
  const r = 자료 === undefined || 접두사 === undefined || (종류 !== undefined && 종류 !== '화면만') ? null : 옮김보기(자료, 접두사);
  if (r === null) {
    console.error('쓰는 법: npx tsx scripts/authoring-learn-prd.ts <자료 폴더> <접두사> [화면만] — 자료 폴더에 game-map.txt 가 있어야 한다');
    return 2;
  }
  const 남은 = new Set(r.빠짐);
  const 옮길 = r.들.filter((x) => 남은.has(x.줄));
  // 빌드 근거 줄은 이미 이었어도 보인다 — 그 항목 근거를 CLI 로 읽은 값으로 바꿔야 한다
  const 지도에만 = r.들.flatMap(({ 줄, 가름 }) => (가름.종류 === '지도' && (!이었나(줄) || 가름.이유 === 빌드근거) ? [`- ${줄.key} — ${가름.이유}${이었나(줄) ? ' · 이미 PRD 에 이었다' : ''}`] : []));
  console.log([
    `# 배운 것 → PRD — 아직 안 옮긴 줄 ${옮길.length}(확인 ${옮길.filter((x) => x.가름.종류 === '확인').length} · 판정 ${옮길.filter((x) => x.가름.종류 === '판정').length} · 버그 후보 ${옮길.filter((x) => x.가름.종류 === '버그').length}) · 이미 이은 줄 ${r.들.filter((x) => 이었나(x.줄)).length} · 지도에만 둘 줄 ${지도에만.length}. 줄 전부는 찾기 명령으로 본다`,
    ...묶음글(옮길, r.지금),
    ...(지도에만.length === 0 ? [] : ['## 지도에만 — PRD 에 쓰지 않는다', ...지도에만]),
    ...r.틀림.map((s) => `고칠 것: ${s}`),
    ...r.경고.map((s) => `살펴볼 것: ${s}`),
  ].join('\n'));
  return r.틀림.length > 0 || (종류 === '화면만' && 옮길.length > 0) ? 1 : 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = 실행(process.argv.slice(2));
