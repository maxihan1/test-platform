// 결정 목록의 판단 — 고른 것 중 보낼 것 · ③ 이 켜졌나 · 「진행하면 이렇게 됩니다」 차례. 그림은 AuthoringDecide*.tsx 가 그린다 (도메인/작성 §3.6 「★ 결정 목록」 진행)

import { 상한 } from '../prd/rules.js';
import type { 결정항목, 고르기, 보낼고름 } from './decideApi.js';

/** 항목 하나에 고른 값. 안 고른 항목은 표에 없다 — 고른 버튼을 한 번 더 누르면 빠진다 */
export interface 고른값 {
  pick: 고르기;
  text?: string;
  option?: number;
  env?: string;
  /** PRD 초안 카드에서 체크한 줄의 차례 번호 */
  rows?: number[];
  /** 테스트가 확인하지 않은 화면에서 체크한 틀 */
  screens?: string[];
  /** 테스트가 확인하지 않은 화면에서 [처음부터 다시 탐색]을 켰다 */
  rescan?: true;
}

export type 고른표 = ReadonlyMap<string, 고른값>;

type 항목of<K extends 결정항목['kind']> = Extract<결정항목, { kind: K }>;
type 초안항목 = 항목of<'PRD_DRAFT'>;

export type 탭 = 'approve' | 'fail' | 'check' | 'update';

/** 주소의 글자가 탭 이름이면 그것, 아니면 null. 손으로 고친 주소가 없는 탭을 고르지 않게 한다 */
export function 탭읽기(글: string | null): 탭 | null {
  return (['approve', 'fail', 'check', 'update'] as const).find((x) => x === 글) ?? null;
}

/**
 * 항목이 드는 탭 — 승인 대기 · 결함 판정 · 요구사항 확인 · 테스트 업데이트(2026-11-04 사용자 · §3.6 「★ 결정 목록」 「탭」).
 * 서버 묶음(group)은 셋이라 ② 를 실패 · 설명 안 되는 줄 · 작성 결과의 기획서와 다름과 그 밖으로 가른다
 */
export function 탭of(x: 결정항목): 탭 {
  if (x.kind === 'APPLY' || x.kind === 'FIX') return 'approve';
  if (x.kind === 'FAIL' || x.kind === 'NOTE' || x.kind === 'DIFF') return 'fail';
  if (x.kind === 'CHECK' || x.kind === 'PRD_DRAFT') return 'check';
  return 'update';
}

/**
 * 승인 대기를 기다리는 ③(needsApply)은 탭에서 못 고른다 — 서버는 같은 진행에 ① 을 모두 「승인」으로 담아야 받는데(BAD_PICK),
 * 적용은 탭마다 따로라 둘을 한 번에 보낼 자리가 없다. 승인한 뒤 그 반영이 끝나면 ③ 이 다시 선다
 */
export const 켜졌나 = (x: 결정항목): boolean => x.needsApply !== true;

/**
 * 먼저 볼 질문 — 케이스 줄에 Fail · 기획서와 다름 · 입력이 필요한 케이스가 하나라도 있다. 서버가 CHECK 를 싣는 차례(decisions.ts)와 같은 기준이다.
 * 확인 필요 504건 중 이런 27건이 다른 질문에 섞여 있었다 (작성-결정 "먼저 볼 질문" · 2026-12-20)
 */
export const 먼저볼 = (x: 항목of<'CHECK'>): boolean => x.cases !== null && x.cases.fail + x.cases.specDiffers + x.cases.held > 0;

/** [결함 판정] 탭 항목(실패 판정 · 설명 안 되는 줄 · 작성 결과의 기획서와 다름)이 커버하는 요구사항 번호. 같은 요구사항을 두 탭에서 따로 물었다(BRMO-REQ-727~730) */
export function 결함판정요구(items: readonly 결정항목[]): Set<string> {
  return new Set(items.flatMap((x) => (x.kind === 'FAIL' || x.kind === 'NOTE' || x.kind === 'DIFF' ? x.reqs.map((r) => r.reqId) : [])));
}

/** [요구사항 확인] 탭이 묻는 요구사항 번호. 기획서와 다름 카드가 같은 요구사항을 그 탭에서도 묻는다고 적는다(위 결함판정요구의 반대 방향) */
export const 확인요구 = (items: readonly 결정항목[]): Set<string> => new Set(items.flatMap((x) => (x.kind === 'CHECK' ? [x.reqId] : [])));

type 다름항목 = 항목of<'DIFF'>;

/** 따옴표 하나로 싼 값은 글이다. null · undefined 는 화면에서 값을 못 읽은 것이다(scripts/authoring-fail-step.ts 값꼬리) */
const 꼬리값 = (v: string): string | null => (v === 'null' || v === 'undefined' ? null : /^\x22.*\x22$/su.test(v) ? v.slice(1, -1) : v);

/**
 * 확인 문장 Fail 줄 `검증 실패: <문장> (기대 <값> · 화면 <값>)` 을 문장 · 기대 결과 · 화면 값으로 나눈다. 앱 · 게임 실행 명령이 붙이는 형태다.
 * 그 밖의 형태(값 꼬리가 없는 줄 · 다른 오류)는 null 이고 화면이 문장을 그대로 보인다
 */
export function 기대화면(statement: string): { 문장: string; 기대: string | null; 화면: string | null } | null {
  const m = /^(?:Error: )?검증 실패: (.*) \(기대 (.*?) · 화면 (.*)\)$/su.exec(statement);
  return m === null ? null : { 문장: m[1]!, 기대: 꼬리값(m[2]!), 화면: 꼬리값(m[3]!) };
}

/** 같은 질문인지 보는 확인 문장 형태. 앞말과 값 꼬리를 떼고 따옴표 안 글 · 색 값 · 숫자를 자리표로 바꾼다 */
export function 문장형태(statement: string): string {
  const 몸 = 기대화면(statement)?.문장 ?? statement.replace(/^(?:Error: )?검증 실패: /u, '');
  return 몸
    .replace(/\x22[^\x22]*\x22|“[^”]*”|‘[^’]*’|\x27[^\x27]*\x27/gu, '"…"')
    .replace(/#[0-9A-Fa-f]{6}\b/gu, '#…')
    .replace(/\d+/gu, '0');
}

/**
 * 기획서와 다름 카드 묶음. 같은 작성 실행 · 첫 요구사항의 기능 이름 · 확인 문장 형태가 같으면 한 장이고 차례는 처음 나온 자리다.
 * [따로 답하기]를 누른 케이스(따로)는 그 묶음 바로 뒤에 한 장씩 선다. BRMO #16842 의 14건이 9장이 된다 (작성-결정 "기획서와 다름 카드")
 */
export function 다름카드들(items: readonly 다름항목[], 따로: ReadonlySet<string>): 다름항목[][] {
  const 묶음 = new Map<string, 다름항목[]>();
  for (const x of items) {
    const 키 = [String(x.requestId), x.reqs[0]?.feature ?? '', 문장형태(x.statement)].join('\u0000');
    묶음.set(키, [...(묶음.get(키) ?? []), x]);
  }
  return [...묶음.values()].flatMap((들) => {
    const 남음 = 들.filter((x) => !따로.has(x.key));
    return [...(남음.length === 0 ? [] : [남음]), ...들.filter((x) => 따로.has(x.key)).map((x) => [x])];
  });
}

/** 요구 문장 상한을 넘었나 — 서버(PUT /api/prd 와 같은 상한)가 진행 전체를 BAD_PICK 으로 거절하므로 미리 빼고 칸 곁에 알린다 */
export const 넘치나 = (글: string) => 글.length > 상한.요구문장;

export function 고름바꾼표(고른: 고른표, key: string, 값: 고른값 | null): Map<string, 고른값> {
  const 새 = new Map(고른);
  if (값 === null) 새.delete(key);
  else 새.set(key, 값);
  return 새;
}

/** 확인 필요 하나가 요구 문장을 바꾸나 — 같은 문장을 적으면 서버도 확정으로 본다(decisionItems.ts `결정판`) */
function 문장(x: 항목of<'CHECK'>, 값: 고른값): string | null {
  const 글 = 값.pick === 'PICK' ? (값.option === undefined ? undefined : x.options[값.option]?.quote) : 값.pick === 'EDIT' || 값.pick === 'OWN' ? 값.text : undefined;
  return 글 === undefined || 글.trim() === '' || 넘치나(글) ? null : 글;
}

/** 다 고른 것만 보낸다 — 문장 칸이 비었거나 넘쳤거나 대상 서버를 안 고른 것은 사람이 아직 고르는 중이다 */
export function 보낼것(items: readonly 결정항목[], 고른: 고른표): 보낼고름[] {
  return items.flatMap((x): 보낼고름[] => {
    const 값 = 고른.get(x.key);
    if (값 === undefined || !x.picks.includes(값.pick) || !켜졌나(x)) return [];
    if (x.kind === 'PRD_DRAFT') {
      if (값.pick !== 'TAKE') return [{ key: x.key, pick: 값.pick }];
      return 값.rows === undefined || 값.rows.length === 0 ? [] : [{ key: x.key, pick: 'TAKE', rows: 값.rows }];
    }
    if (x.kind === 'CHECK' && 값.pick !== 'SAME') {
      const 새문장 = 문장(x, 값);
      if (새문장 === null) return [];
      return [값.pick === 'PICK' ? { key: x.key, pick: 'PICK', option: 값.option! } : { key: x.key, pick: 값.pick, text: 새문장 }];
    }
    if ((x.kind === 'NOTE' || x.kind === 'DIFF') && 값.pick === 'EDIT') {
      // 고칠 요구의 문장과 같으면 고친 것이 없다 — 서버도 BAD_PICK 으로 거절한다
      const 요구 = x.reqs[값.option ?? 0];
      const 글 = 값.text ?? '';
      return 요구 === undefined || 글.trim() === '' || 넘치나(글) || 글 === 요구.text ? [] : [{ key: x.key, pick: 'EDIT', text: 글, option: 값.option ?? 0 }];
    }
    if (x.kind === 'API_CHANGED') return (값.env ?? '') === '' ? [] : [{ key: x.key, pick: 값.pick, env: 값.env! }];
    if (x.kind === 'SCREENS') {
      // 체크한 화면이 없으면 안 보낸다(다시 탐색은 체크 없이 모든 화면이다). 물려받을 대조가 없으면 대상 서버도 골라야 한다
      if ((값.rescan !== true && (값.screens ?? []).length === 0) || (x.env === null && (값.env ?? '') === '')) return [];
      const 고른화면 = 값.rescan === true ? { rescan: true as const } : { screens: 값.screens! };
      return [{ key: x.key, pick: 값.pick, ...고른화면, ...(x.env === null ? { env: 값.env! } : {}) }];
    }
    return [{ key: x.key, pick: 값.pick }];
  });
}

/** 초안에서 담는 줄 셈 — 확인 필요는 체크 안 한 「화면만 보고 적음」 줄 가운데 지금 기획서에 아직 있는 것(서버도 같은 줄을 확인 필요로 남긴다) */
export interface 초안셈 {
  추가: number;
  수정: number;
  삭제: number;
  확인: number;
}

export type 차례줄 =
  | { 곳: 'BUG'; 종류: 'bug'; keys: string[]; tcId: string; 설명: boolean; 다름: boolean }
  | { 곳: 'TEST'; 종류: 'diffTest'; keys: string[]; tcId: string }
  | { 곳: 'PRD'; 종류: 'prd'; keys: string[]; version: number; 바뀜: { kind: 'EDIT' | 'PICK' | 'CONFIRM'; reqId: string }[]; 초안: 초안셈 | null }
  | { 곳: 'PRD'; 종류: 'draftDrop' | 'draftRetry'; keys: string[]; 이슈: string[] }
  | { 곳: 'TEST'; 종류: 'apply' | 'reject'; keys: string[]; rootId: number }
  | { 곳: 'TEST'; 종류: 'fix'; keys: string[]; 화면: number; 문장: number; 바뀐요구: boolean; 바뀐요구수: number | null; 같이: boolean; 초안: number }
  | { 곳: 'TEST'; 종류: 'api'; keys: string[]; 수: number | null }
  | { 곳: 'TEST'; 종류: 'screens'; keys: string[]; 수: number | null; 다시: boolean };

/** 바뀐 요구 묶음의 번호 수. 열린 작성이 있으면 서버가 null 로 준다 */
export function 바뀐요구수(x: 항목of<'PRD_CHANGED'>): number | null {
  return x.changed === null || x.added === null || x.removed === null ? null : x.changed.length + x.added.length + x.removed.length;
}

/** 바뀐 API 가운데 다시 쓸 것 — 없어진 API 는 그 케이스를 PR 에 삭제 제안만 한다 */
export const 다시쓸API = (x: 항목of<'API_CHANGED'>) => (x.operations === null ? null : x.operations.filter((o) => o.change !== 'REMOVED'));

function 초안셈of(카드들: readonly 초안항목[], 보냄: ReadonlyMap<string, 보낼고름>): 초안셈 {
  const 셈 = { 추가: 0, 수정: 0, 삭제: 0, 확인: 0 };
  for (const 카드 of 카드들) {
    const 체크 = new Set(보냄.get(카드.key)?.rows);
    카드.rows.forEach((r, i) => {
      if (체크.has(i)) {
        if (r.op === 'ADD') 셈.추가 += 1;
        else if (r.op === 'EDIT') 셈.수정 += 1;
        else 셈.삭제 += 1;
      } else if (!r.sure && !r.gone) 셈.확인 += 1;
    });
  }
  return 셈;
}

/**
 * 「진행하면 이렇게 됩니다」 — 서버가 도는 차례 그대로(decisionRun.ts): 버그 → 기획서 새 버전 → 반영 → 고치기 · 다시 만들기 → 보완.
 * 문장이 바뀌거나 화면이 맞음을 고르면 바뀐 요구를 안 골라도 같은 요청에서 같이 다시 만든다 — 기준 버전이 하나라서다
 */
export function 차례(items: readonly 결정항목[], 고른: 고른표, prdVersion: number): 차례줄[] {
  const 보냄 = new Map(보낼것(items, 고른).map((p) => [p.key, p]));
  const 고른항목 = items.filter((x) => 보냄.has(x.key));
  const 줄: 차례줄[] = [];
  for (const x of 고른항목) {
    if ((x.kind === 'FAIL' || x.kind === 'NOTE' || x.kind === 'DIFF') && 보냄.get(x.key)!.pick === 'BUG') 줄.push({ 곳: 'BUG', 종류: 'bug', keys: [x.key], tcId: x.tcId, 설명: x.kind === 'NOTE', 다름: x.kind === 'DIFF' });
  }
  // 테스트 수정은 판정 기록만 남긴다. 케이스는 반영된 뒤 [남은 Fail 수정]이 수정한다(서버 단계 없음 · decisionRun.ts)
  for (const x of 고른항목) if (x.kind === 'DIFF' && 보냄.get(x.key)!.pick === 'TEST') 줄.push({ 곳: 'TEST', 종류: 'diffTest', keys: [x.key], tcId: x.tcId });
  // 설명 안 되는 줄 · 작성 결과의 기획서와 다름의 PRD 수정 — 덮는 요구 하나의 문장을 바꾼다. 확인 필요 결정과 한 버전에 든다
  const 설명수정 = 고른항목.filter((x): x is 항목of<'NOTE' | 'DIFF'> => (x.kind === 'NOTE' || x.kind === 'DIFF') && 보냄.get(x.key)!.pick === 'EDIT');

  const 확인 = 고른항목.filter((x): x is 항목of<'CHECK'> => x.kind === 'CHECK');
  const 바뀜 = 확인.map((x) => {
    const p = 보냄.get(x.key)!;
    const kind = p.pick === 'PICK' ? 'PICK' : p.text !== undefined && p.text !== x.text ? 'EDIT' : 'CONFIRM';
    return { kind, reqId: x.reqId } as const;
  });
  const 담음 = 고른항목.filter((x): x is 초안항목 => x.kind === 'PRD_DRAFT' && 보냄.get(x.key)!.pick === 'TAKE');
  const 초안 = 담음.length === 0 ? null : 초안셈of(담음, 보냄);
  const 설명바뀜 = 설명수정.map((x) => ({ kind: 'EDIT' as const, reqId: x.reqs[보냄.get(x.key)!.option ?? 0]!.reqId }));
  if (확인.length + 설명수정.length > 0 || 담음.length > 0) {
    줄.push({ 곳: 'PRD', 종류: 'prd', keys: [...확인, ...설명수정, ...담음].map((x) => x.key), version: prdVersion + 1, 바뀜: [...바뀜, ...설명바뀜], 초안 });
  }

  for (const x of 고른항목) if (x.kind === 'APPLY') 줄.push({ 곳: 'TEST', 종류: 보냄.get(x.key)!.pick === 'REJECT' ? 'reject' : 'apply', keys: [x.key], rootId: x.rootId });

  const 화면들 = 고른항목.filter((x) => x.kind === 'FAIL' && 보냄.get(x.key)!.pick === 'SCREEN');
  const 문장수 = 확인.filter((x) => {
    const p = 보냄.get(x.key)!;
    return p.pick === 'PICK' ? x.options[p.option!]?.quote !== x.text : p.text !== undefined && p.text !== x.text;
  }).length + 설명수정.length;
  const 요구항목 = items.find((x): x is 항목of<'PRD_CHANGED'> => x.kind === 'PRD_CHANGED');
  const 다시고름 = 요구항목 !== undefined && 보냄.has(요구항목.key);
  const 같이 = 화면들.length + 문장수 > 0;
  const 초안줄수 = 초안 === null ? 0 : 초안.추가 + 초안.수정 + 초안.삭제;
  if (다시고름 || 같이 || 초안줄수 > 0) {
    줄.push({
      곳: 'TEST',
      종류: 'fix',
      keys: [...(다시고름 ? [요구항목.key] : []), ...화면들.map((x) => x.key), ...담음.map((x) => x.key)],
      화면: 화면들.length,
      문장: 문장수,
      바뀐요구: 다시고름 || (같이 && 요구항목 !== undefined),
      바뀐요구수: 요구항목 === undefined ? null : 바뀐요구수(요구항목),
      같이: 같이 && 요구항목 !== undefined && !다시고름,
      초안: 초안줄수,
    });
  }
  const API = 고른항목.find((x): x is 항목of<'API_CHANGED'> => x.kind === 'API_CHANGED');
  if (API !== undefined) 줄.push({ 곳: 'TEST', 종류: 'api', keys: [API.key], 수: 다시쓸API(API)?.length ?? null });
  const 화면 = 고른항목.find((x): x is 항목of<'SCREENS'> => x.kind === 'SCREENS');
  if (화면 !== undefined) 줄.push({ 곳: 'TEST', 종류: 'screens', keys: [화면.key], 수: 보냄.get(화면.key)!.screens?.length ?? null, 다시: 보냄.get(화면.key)!.rescan === true });
  for (const 종류 of ['draftDrop', 'draftRetry'] as const) {
    const 대상 = 고른항목.filter((x): x is 초안항목 => x.kind === 'PRD_DRAFT' && 보냄.get(x.key)!.pick === (종류 === 'draftDrop' ? 'DROP' : 'RETRY'));
    if (대상.length > 0) 줄.push({ 곳: 'PRD', 종류, keys: 대상.map((x) => x.key), 이슈: 대상.flatMap((x) => x.issues.map((i) => i.key)) });
  }
  return 줄;
}

/** 진행 뒤 차례 줄마다 서버가 세운 요청 번호 — 기획서 · 버그는 요청이 없다. 문장 변경만으로 세운 고치기는 key 가 null 이다 */
export function 줄요청(줄: 차례줄, steps: readonly { step: number; key: string | null; requestId: number | null }[]): number | null {
  // 테스트 수정은 서버가 단계를 세우지 않는다(0 은 맞는 단계가 없다)
  const 단계 = { bug: 1, diffTest: 0, prd: 2, apply: 3, reject: 3, fix: 4, api: 4, screens: 5, draftDrop: 6, draftRetry: 6 }[줄.종류];
  const 맞음 = steps.find((s) => s.step === 단계 && s.requestId !== null && (s.key === null ? 줄.종류 === 'fix' : 줄.keys.includes(s.key)));
  return 맞음?.requestId ?? null;
}
