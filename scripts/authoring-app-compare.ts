// 앱 기획서 비교하기 — 표준 기획서 항목마다 배운 것과 비교한 종류 표(app-compare.json) 검사(장치 ③) · 시작 표시 · 해 본 기록 고르기 (도메인/작성 §3.6 「★ 앱 배우기」 「기획서 비교하기」 · APP-F5-04)
// 쓰는 법(자식이 기획서 비교하기를 끝내기 전에 스스로 검사): npx tsx scripts/authoring-app-compare.ts <자료 폴더> <접두사> — 0 지남 · 1 고칠 것 있음 · 2 부를 수 없음
// 에이전트의 앱 탐색 체크포인트가 같은 손으로 다시 본다. 폰 없이 파일만 읽는다
import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { PrdItem } from '@platform/kit/types';

import { 본문상한 } from '../apps/admin/src/prd/rules.js';
import { type 앱배운줄, type 적은앱줄, 배운것올리기, 배움상한, 앱배움자리, 적은줄들, 지금배운것, 지금빌드 } from './authoring-app-learned.js';
import { 앱에만근거글, 여러화면묶음 } from './authoring-app-compare-check.js';
import { type 대조근거, 대조틀림 } from './authoring-app-judge.js';
import { type 해본기록, 기록읽기상한, 해본기록읽기 } from './authoring-app-try.js';
import { 넘긴근거들 } from './authoring-held-carried.js';
import { 옛칸읽기 } from './authoring-old-keys.js';
import { 자름 } from './authoring-learn-map.js';
import { type 옮긴항목, 옮긴것읽기 } from './authoring-prd.js';
import { type 화면통로, 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';

export const 앱비교자리 = { 표: 'app-compare.json', 시작: 'app-compare.start', 케이스시작: 'app-cases.start' } as const;

/** 요구가 될 수 있는 종류 — 이 종류의 확인 줄은 다 표에 들어야 한다. ASK · ODD · NOTE 는 테스터 줄이다 */
const 요구종류 = new Set(['SCREEN', 'RULE', 'INPUT', 'STATE', 'FLOW', 'ROLE', 'SIGNAL']);
const 종류들 = ['같음', '다름', '기획서에만'] as const;
/**
 * 해 본 기록 없이 진행 불가 · 보류가 되는 환경 이유 — 닫힌 머리 목록이다. 「계정 레벨이 오르는 조건」 같은 앱 규칙이 빠지지 않게 머리로만 본다.
 * 어드민 키 없음은 시작 상태를 만들 길이 관리 API 뿐인데 대상 서버 줄에 키가 없을 때다(2026-12-04 PRP-F3-01). 준비 불가는 전제 칸 상태를 만들 API · 관리 키 · 앱 설정이 없어 디바이스 실행 전에 보류한 것이다(2026-12-09 사용자 · 전제 칸마다 만들기와 확인 짝)
 */
export const 환경이유 = /^(?:폰을 못 잡음|앱 서버에 못 닿음|테스트 계정 없음|두 번째 계정 없음|일회용 계정 없음|다른 앱 결제|다른 앱 로그인|어드민 키 없음|준비 불가)/;
export const 기록형태 = /\d{17}-[\p{L}\p{N}_-]{1,60}\.json/gu;
// 이유에서 뽑는 형태와 같아야 센 기록을 댈 수 있다
const 기록이름형태 = /^\d{17}-[\p{L}\p{N}_-]{1,60}\.json$/u;

/** 이유 — 「기획서에만」을 해 볼 수 없는 환경(앱 서버에 못 닿음 등)일 때만 쓴다. 대조 — 판정 명령(authoring-app-judge.ts)이 해 본 기록으로 정한 근거 */
export interface 비교항목 { 요구: string; 종류: (typeof 종류들)[number]; 배운줄: string[]; 해본것: string[]; 이유?: string; 대조?: 대조근거 }
export interface 앱에만줄 { 배운줄: string; 요구?: string; 안옮김?: string }
export interface 비교표 { 항목: 비교항목[]; 앱에만: 앱에만줄[] }
/** 에이전트가 시작 표시에 적는 이번 범위 — 이어 작성 · 반영은 맡은 요구만, 화면만은 이번 결과 항목만 본다 */
export interface 비교범위 { 맡은요구?: string[]; 화면만?: boolean }

const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 글목록인가 = (v: unknown): v is string[] => Array.isArray(v) && v.every(글인가);
const JSON읽기 = (자리: string, 이름: string, 상한: number): unknown => {
  try {
    return JSON.parse(안전히읽기(자리, 이름, 상한) ?? 'null') as unknown;
  } catch {
    return null;
  }
};

/** 표를 읽는다. 없거나 형태가 틀리면 이유 글 */
export function 비교표읽기(글: string | null): 비교표 | string {
  const 이름 = 앱비교자리.표;
  if (글 === null) return `${이름} 이 없거나 1MB 를 넘는다 — 표준 기획서 항목마다 종류를 적는다`;
  let 몸: { 항목?: unknown; 앱에만?: unknown } | null;
  try {
    몸 = JSON.parse(글) as typeof 몸;
  } catch {
    return `${이름} 을 JSON 으로 못 읽었다`;
  }
  if (!Array.isArray(몸?.항목) || (몸.앱에만 !== undefined && !Array.isArray(몸.앱에만))) return `${이름} 에 「항목」 배열이 없다`;
  const 항목: 비교항목[] = [];
  for (const [i, 원래] of (몸.항목 as Record<string, unknown>[]).entries()) {
    const x = 옛칸읽기(원래);
    if (!글인가(x?.요구) || !(종류들 as readonly unknown[]).includes(x.종류) || (x.배운줄 !== undefined && !글목록인가(x.배운줄)) || (x.해본것 !== undefined && !글목록인가(x.해본것)) || (x.이유 !== undefined && !글인가(x.이유))) {
      return `${이름} 항목 ${String(i + 1)} 의 형태가 틀렸다 — 요구 · 종류(「같음」 · 「다름」 · 「기획서에만」) · 배운줄(열쇠 배열) · 해본것(기록 이름 배열)`;
    }
    // 대조는 검사가 기록을 다시 읽어 맞춰 보니 여기서는 객체인지만 본다
    항목.push({ 요구: x.요구, 종류: x.종류 as 비교항목['종류'], 배운줄: (x.배운줄 as string[] | undefined) ?? [], 해본것: (x.해본것 as string[] | undefined) ?? [], ...(x.이유 === undefined ? {} : { 이유: x.이유 as string }), ...(typeof x.대조 === 'object' && x.대조 !== null ? { 대조: x.대조 as 대조근거 } : {}) });
  }
  const 앱에만: 앱에만줄[] = [];
  for (const [i, x] of ((몸.앱에만 ?? []) as Record<string, unknown>[]).entries()) {
    if (!글인가(x?.배운줄) || (x.요구 !== undefined && !글인가(x.요구)) || (x.안옮김 !== undefined && !글인가(x.안옮김))) {
      return `${이름} 앱에만 ${String(i + 1)} 의 형태가 틀렸다 — 배운줄(열쇠) · 요구(더한 항목 번호) 또는 안옮김(이유)`;
    }
    앱에만.push({ 배운줄: x.배운줄, ...(x.요구 === undefined ? {} : { 요구: x.요구 as string }), ...(x.안옮김 === undefined ? {} : { 안옮김: x.안옮김 as string }) });
  }
  return { 항목, 앱에만 };
}

/** 시작 표시 — 이미 있으면 그대로 둔다(이어받은 실행이 앞 세션의 해 본 기록을 잃지 않게). 범위는 기획서 비교 표시에만 적는다 */
export function 시작적기(자료: string, 이름: string, 범위: 비교범위 = {}): void {
  if (!existsSync(join(자료, 이름))) 새로쓰기(join(자료, 이름), JSON.stringify(범위));
}

/** 에이전트가 세션을 띄우기 직전에 — 기획서 비교 표시는 늘, 케이스 표시는 케이스를 쓰는 세션(끝 종류 · 한 세션뿐인 작성) 앞에 */
export function 앱시작적기(자료: string, 탐색: { 까지: true } | { 끝: string } | undefined, 범위: 비교범위): void {
  시작적기(자료, 앱비교자리.시작, 범위);
  if (탐색 === undefined || '끝' in 탐색) 시작적기(자료, 앱비교자리.케이스시작);
}

export function 범위읽기(자료: string): 비교범위 {
  const 몸 = JSON읽기(자료, 앱비교자리.시작, 100_000) as 비교범위 | null;
  return { ...(글목록인가(몸?.맡은요구) ? { 맡은요구: 몸.맡은요구 } : {}), ...(몸?.화면만 === true ? { 화면만: true } : {}) };
}

/**
 * 시작 표시보다 늦게 바뀐 해 본 기록 이름 — 누르기 · 적기 · 밀기 · 딥링크가 없는 「본 기록」(해봄 false · 화면 읽기 · 도우미 줄만 든 묶음)은 안 센다. 표시가 없으면 다 받는다.
 * 배우기 때 남긴 기록이 기획서 비교하기 · 케이스의 근거가 되지 않게 표시로 가른다
 */
export function 이번기록들(자료: string, 표시: string): Set<string> {
  const 정보 = lstatSync(join(자료, 표시), { throwIfNoEntry: false });
  const 뒤 = 정보?.isFile() === true ? 정보.mtimeMs : 0;
  const 폴더 = join(자료, 앱배움자리.기록);
  // 앞 작성에서 이어받은 기록은 표시가 없어도 이번 기록이 아니다. 보류 검사가 같은 요구사항 줄에서만 따로 받는다(authoring-held-carry)
  const 넘긴 = 넘긴근거들(자료);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더);
  } catch {
    return new Set();
  }
  return new Set(이름들.filter((x) => {
    if (!기록이름형태.test(x) || 넘긴.has(x)) return false;
    const f = lstatSync(join(폴더, x), { throwIfNoEntry: false });
    return f?.isFile() === true && f.mtimeMs >= 뒤 && (JSON읽기(폴더, x, 기록읽기상한) as { 해봄?: unknown } | null)?.해봄 === true;
  }));
}

/** 이유가 대는 이번 기록 — `해 본 것:` 뒤의 기록 이름 가운데 이번 기록인 것 */
export const 댄기록 = (이유: string, 이번: ReadonlySet<string>): string[] =>
  /해 본 것:/.test(이유) ? [...new Set([...이유.matchAll(기록형태)].map((m) => m[0]).filter((x) => 이번.has(x)))] : [];

/** 확인 줄 — 확인 믿음이고 지금 빌드에서 본 줄(지금 빌드를 모르면 빌드로 가르지 않는다). 다른 빌드의 확인 줄은 다시 볼 것이다 */
const 확인줄인가 = (x: 앱배운줄, 빌드: string | undefined): boolean => x.learned.belief === 'CONFIRMED' && (빌드 === undefined || x.learned.build === 빌드);
/** 덜 봄 줄 — 기획서 비교 세션이 새로 적은 줄은 확인을 못 받아 덜 봄에 머문다(§3.6 「지도 확인 기준」 4). 앱에만 항목으로는 올릴 수 있다 */
const 덜봄줄인가 = (x: 앱배운줄, 빌드: string | undefined): boolean => x.learned.belief === 'SEEN' && (빌드 === undefined || x.learned.build === 빌드);
const 칸 = (x: 앱배운줄): Record<string, unknown> => (typeof x.learned.data === 'object' && x.learned.data !== null && !Array.isArray(x.learned.data) ? (x.learned.data as Record<string, unknown>) : {});

export interface 비교재료 {
  표: 비교표;
  줄들: readonly 앱배운줄[];
  빌드?: string;
  /** 이번 결과(out/prd.json) 항목 — 없으면 null */
  결과: readonly 옮긴항목[] | null;
  지금판: readonly PrdItem[];
  /** 기획서 비교 시작 뒤의 해 본 기록 */
  이번: ReadonlySet<string>;
  범위: 비교범위;
  /** 해 본 기록 읽기 — 없으면 기록 대조가 다 확인 못 함이다 */
  기록읽기?: (이름: string) => 해본기록 | null;
}

/** 종류를 적어야 하는 항목 번호 — 이어 작성 · 반영은 맡은 요구, 이번 결과가 있으면 그 항목, 없으면 현재 버전(화면만은 이번 결과뿐이다) */
function 볼항목(r: 비교재료, 모두: ReadonlyMap<string, 옮긴항목>): string[] {
  if (r.범위.맡은요구 !== undefined) return r.범위.맡은요구.filter((n) => 모두.has(n));
  if (r.결과 !== null) return r.결과.flatMap((i) => [i.reqId ?? i.임시].filter(글인가));
  return r.범위.화면만 === true ? [] : r.지금판.map((i) => i.reqId);
}

/** 아직 표에도 PRD 에도 안 이은 요구 종류 확인 줄 — 앞 작성이 이은 줄(data.요구 가 현재 버전에 있다) · 안 옮기기로 한 줄은 뺀다 */
export function 빠진줄들(r: 비교재료): 앱배운줄[] {
  if (r.범위.맡은요구 !== undefined) return [];
  const 있는번호 = new Set(r.지금판.map((i) => i.reqId));
  const 든 = new Set([...r.표.항목.flatMap((x) => x.배운줄), ...r.표.앱에만.map((x) => x.배운줄)]);
  return r.줄들.filter((x) => 요구종류.has(x.kind) && 확인줄인가(x, r.빌드) && !든.has(x.key) && !글인가(칸(x).안옮김) &&
    ![칸(x).요구].flat().some((n) => typeof n === 'string' && 있는번호.has(n)));
}

/** 장치 ③ — 표 빈칸 · 틀린 근거. 비면 지났다 */
export function 비교검사(r: 비교재료): string[] {
  const 모두 = new Map<string, 옮긴항목>([...r.지금판.map((i) => [i.reqId, i] as const), ...(r.결과 ?? []).flatMap((i) => [i.reqId, i.임시].filter(글인가).map((n) => [n, i] as const))]);
  const 줄 = new Map(r.줄들.map((x) => [x.key, x]));
  const 틀림: string[] = [];
  const 확인줄틀림 = (열쇠: string, 자리: string): string[] => {
    const x = 줄.get(열쇠);
    if (x === undefined) return [`${자리} — 배운 것에 없는 열쇠다(${열쇠})`];
    return 확인줄인가(x, r.빌드) ? [] : [`${자리} — ${열쇠} 는 확인 줄이 아니다(${x.learned.belief ?? '믿음 없음'}${x.learned.build === r.빌드 || r.빌드 === undefined ? '' : ` · 빌드 ${x.learned.build ?? '없음'}`}) — 확인까지 올리거나 「기획서에만」으로 간다`];
  };
  const 종류수 = new Map<string, number>();
  for (const n of [...r.표.항목.map((x) => x.요구), ...r.표.앱에만.flatMap((x) => [x.요구].filter(글인가))]) 종류수.set(n, (종류수.get(n) ?? 0) + 1);
  for (const n of 볼항목(r, 모두)) {
    const 수 = 종류수.get(n) ?? 0;
    if (수 === 0) 틀림.push(`${n} — 종류가 없다(같음 · 다름 · 기획서에만, 앱에만으로 더한 항목이면 앱에만 줄의 요구)`);
    else if (수 > 1) 틀림.push(`${n} — 종류가 ${String(수)}개다 — 하나만 적는다`);
  }
  for (const x of r.표.항목) {
    const 자리 = `${x.요구}(${x.종류})`;
    const 항목 = 모두.get(x.요구);
    if (항목 === undefined) {
      틀림.push(`${자리} — 표준 기획서에 없는 번호다`);
      continue;
    }
    틀림.push(...대조틀림(x, 항목.text, r));
    if (x.종류 === '기획서에만') {
      if (x.이유 !== undefined && 환경이유.test(x.이유)) continue;
      const 댄 = x.해본것.filter((n) => r.이번.has(n));
      if (댄.length === 0) 틀림.push(`${자리} — 기획서 비교 시작 뒤의 해 본 기록을 안 댔다 — 폰에서 그 기능을 찾아 해 본 기록 명령으로 해 보고 그 이름을 「해본것」에 적는다${x.해본것.length > 0 ? `(댄 ${x.해본것.slice(0, 3).join(' · ')} 은 이번 기록이 아니거나 화면 읽기 · 도우미 줄만 든 기록이다)` : ''}`);
      continue;
    }
    // 배운 줄이 없는 같음 · 다름은 위 기록 대조가 근거를 본다
    for (const 열쇠 of x.배운줄) 틀림.push(...확인줄틀림(열쇠, 자리));
    if (x.종류 === '다름' && 항목.status === 'NEEDS_CHECK' && 항목.observed === undefined) 틀림.push(`${자리} — 확인 필요 항목인데 배운 값을 현재 동작(observed · where APP_EXPLORE)으로 안 달았다`);
  }
  for (const x of r.표.앱에만) {
    const 자리 = `앱에만 ${x.배운줄}`;
    // 덜 봄 줄도 고를 수 있다 — 요구가 되면 확인 필요 항목(미확정 · 기대값이 아니다)이다. 빠진 줄 검사는 확인 줄만 센다
    const 덜봄 = 줄.get(x.배운줄);
    if (덜봄 === undefined || !덜봄줄인가(덜봄, r.빌드)) 틀림.push(...확인줄틀림(x.배운줄, 자리));
    if (r.범위.맡은요구 !== undefined && x.요구 !== undefined) 틀림.push(`${자리} — 이어 작성 · 반영은 앱에만을 표준 기획서에 더하지 않는다 — 다음 새 작성 · 대조 때 올라간다`);
    if (x.요구 === undefined) {
      if (x.안옮김 === undefined) 틀림.push(`${자리} — 더한 항목 번호(요구)나 안 옮긴 이유(안옮김)가 없다`);
      continue;
    }
    const 항목 = 모두.get(x.요구);
    if (항목 === undefined) 틀림.push(`${자리} — 표준 기획서에 없는 번호다(${x.요구})`);
    else if (항목.status !== 'NEEDS_CHECK' || !항목.basis.some((b) => b.from === '화면')) 틀림.push(`${자리} — ${x.요구} 는 근거 「화면」을 단 확인 필요 항목이어야 한다(배운 줄의 화면 키와 문장)`);
    else if (r.범위.맡은요구 === undefined) 틀림.push(...앱에만근거글(자리, x.요구, x.배운줄, 덜봄, 항목.basis));
  }
  틀림.push(...여러화면묶음(r.표.항목, 줄, (번호) => 모두.get(번호)?.text ?? ''));
  const 빠짐 = 빠진줄들(r);
  if (빠짐.length > 0) 틀림.push(`요구가 될 수 있는 확인 줄 ${String(빠짐.length)}개가 표에 없다 — 같음 · 다름의 배운줄이나 앱에만으로 적는다: ${빠짐.slice(0, 10).map((x) => x.key).join(' · ')}${빠짐.length > 10 ? ` 외 ${String(빠짐.length - 10)}개` : ''}`);
  return 틀림;
}

/** 자료 폴더를 읽어 재료를 모은다 — 표가 없거나 틀리면 그 이유 */
export function 비교재료읽기(자료: string, 접두사: string, 없으면빈표 = false): 비교재료 | string {
  const 글 = 안전히읽기(자료, 앱비교자리.표, 1_000_000);
  const 표 = 글 === null && 없으면빈표 && !existsSync(join(자료, 앱비교자리.표)) ? { 항목: [], 앱에만: [] } : 비교표읽기(글);
  if (typeof 표 === 'string') return 표;
  const 몸 = JSON읽기(join(자료, 'out'), 'prd.json', 본문상한);
  const 옮긴 = 몸 === null ? null : 옮긴것읽기(몸, 접두사);
  const 판 = (JSON읽기(자료, 'prd-current.json', 본문상한 * 2) as { items?: unknown } | null)?.items;
  const 빌드 = 지금빌드(자료);
  return {
    표, 줄들: 지금배운것(자료), ...(빌드 === undefined ? {} : { 빌드 }), 결과: 옮긴 !== null && 'items' in 옮긴 ? 옮긴.items : null,
    지금판: Array.isArray(판) ? (판 as PrdItem[]) : [], 이번: 이번기록들(자료, 앱비교자리.시작), 범위: 범위읽기(자료), 기록읽기: 해본기록읽기(자료),
  };
}

/** 체크포인트가 부르는 손 — 못 지난 이유들 */
export function 비교못지남(자료: string, 접두사: string): string[] {
  const r = 비교재료읽기(자료, 접두사);
  return typeof r === 'string' ? [r] : 비교검사(r).map((s) => `기획서 비교하기 — ${s}`);
}

/** 화면만이 쓸 것이 하나도 없나 — 결과 파일이 없고 표에 넣을 확인 줄도 없다. 체크포인트로 막지 않고 「PRD 에 없는 화면 0」으로 닫는다 */
export function 앱쓸것없나(자료: string, 접두사: string): boolean {
  if (existsSync(join(자료, 'out', 'prd.json'))) return false;
  // 쓸 것이 없으면 표도 안 쓴다 — 표가 없으면 빈 표로 센다
  const r = 비교재료읽기(자료, 접두사, true);
  return typeof r !== 'string' && 빠진줄들(r).length === 0;
}

const 요구번호형태 = /^[A-Z][A-Z0-9]*-REQ-\d{3}$/;

/**
 * 표준 기획서를 올린 뒤(임시 번호가 받은 번호로 바뀐 뒤) 「앱에만」 줄에 더한 번호(data.요구)나 안 옮긴 이유(data.안옮김)를 달아 올린다 —
 * 안 달면 다음 작성의 비교가 같은 줄을 또 「표에 없다」고 짚는다. 같음 · 다름은 기획서 비교 세션이 이미 적었다. 이어 작성 · 반영은 앱에만을 안 올려 건너뛴다. PR 머리 줄
 */
export async function 앱번호달기(통로: 화면통로, 자료: string, 비밀: readonly string[]): Promise<string[]> {
  const 표 = 비교표읽기(안전히읽기(자료, 앱비교자리.표, 1_000_000));
  if (typeof 표 === 'string' || 범위읽기(자료).맡은요구 !== undefined) return [];
  const 줄 = new Map(지금배운것(자료).map((x) => [x.key, x]));
  const 행들: 적은앱줄[] = 표.앱에만.flatMap((e) => {
    const x = 줄.get(e.배운줄);
    const 번호 = e.요구 !== undefined && 요구번호형태.test(e.요구) ? e.요구 : undefined;
    if (x === undefined || (번호 === undefined && e.안옮김 === undefined)) return [];
    const 앞 = 칸(x);
    const 요구 = [...new Set([앞.요구].flat().filter((n): n is string => typeof n === 'string').concat(번호 === undefined ? [] : [번호]))];
    const data = { ...앞, ...(요구.length > 0 ? { 요구 } : {}), ...(e.안옮김 === undefined ? {} : { 안옮김: e.안옮김.slice(0, 200) }) };
    return JSON.stringify(data) === JSON.stringify(앞) ? [] : [{ ...x, learned: { ...x.learned, data } }];
  });
  if (행들.length === 0) return [];
  // 아직 안 올린 줄이 있으면 같이 올린다 — 같은 열쇠는 이번 것이 이긴다
  const 남은 = 적은줄들(안전히읽기(자료, 앱배움자리.적은, 배움상한)).filter((e) => !행들.some((r) => r.key === e.key));
  새로쓰기(join(자료, 앱배움자리.적은), JSON.stringify({ rows: [...남은, ...행들] }));
  const 올림 = await 배운것올리기(통로, 자료, 비밀);
  return 올림.못올림.length > 0 ? 올림.못올림.map((왜) => `앱 배운 줄에 요구 번호: 못 달았음 — ${왜}`) : [`앱 배운 줄에 요구 번호: ${String(행들.length)}줄`];
}

export function 실행(인자: string[]): number {
  const [자료, 접두사] = 인자;
  if (자료 === undefined || 접두사 === undefined || 인자.length !== 2) {
    console.error('쓰는 법: npx tsx scripts/authoring-app-compare.ts <자료 폴더> <접두사>');
    return 2;
  }
  const r = 비교재료읽기(자료, 접두사);
  if (typeof r === 'string') {
    console.error(`[기획서 비교하기] ${r}`);
    return 1;
  }
  const 빠짐 = 빠진줄들(r);
  const 틀림 = 비교검사(r);
  console.log([
    `# 기획서 비교하기 — 항목 ${String(r.표.항목.length)} · 앱에만 ${String(r.표.앱에만.length)} · 표에 아직 없는 확인 줄 ${String(빠짐.length)} · 이번 해 본 기록 ${String(r.이번.size)}`,
    ...빠짐.slice(0, 30).map((x) => `- ${x.key} · ${x.kind}${x.screen === null ? '' : ` · ${x.screen}`} — ${자름(x.learned.text, 120)}`),
    ...(빠짐.length > 30 ? [`- … 외 ${String(빠짐.length - 30)}개(찾기 명령으로 본다)`] : []),
    ...틀림.map((s) => `고칠 것: ${s}`),
  ].join('\n'));
  return 틀림.length === 0 ? 0 : 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = 실행(process.argv.slice(2));
