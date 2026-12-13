// 폰 돌려 보기의 프로시저 몫 — 통째로 돈 기록에서 케이스마다 판정을 읽고 견주며, 전체 상한에 걸리거나 도중에 꺼져 끊긴 프로시저를 가른다 (SPEC 도메인/작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기 — 프로시저 통째로 1번」)
// 돌려 보기는 kit 리포터 없이 Playwright json 을 읽어서 케이스 판정은 kit 이 남긴 첨부(platform-case)에서 읽는다 (도메인/러너 §5.2 「프로시저 실행」)

import { 사라진문구만못읽음 } from './authoring-vanishing.js';
import { 도우미자리 } from './authoring-helper-rewrite.js';
import { stripVTControlCharacters } from 'node:util';

import { BLOCKED, CASE_ATTACHMENT, SKIPPED, STEP_ATTACHMENT, UNREAD } from '@platform/kit/protocol';

import type { 돌린판 } from './authoring-gate3.js';
import { type 판정, 기록자리, 기록종류, 판정하기 } from './authoring-phone-split.js';
import { 값파일들 } from './authoring-game-values.js';
import { 프로시저값읽기 } from './authoring-proc-pieces.js';
import { 늦은판정 } from './authoring-proc-rerun.js';

/** 색 글자를 빼고 첫 줄만 — 오류 글 전체는 길고 대화 토큰을 먹는다 */
export function 첫줄(글: string): string {
  return (stripVTControlCharacters(글).split('\n').find((줄) => 줄.trim() !== '') ?? '').trim().slice(0, 200);
}

/** verify 가 결과에 남긴 확인 한 줄(packages/kit/src/runtime/verify.ts) */
export interface 확인글 {
  statement?: unknown;
  status?: unknown;
  actual?: unknown;
  expected?: unknown;
}

// 글이 길면 처음 다른 자리 앞 20자부터 80자만 싣는다. 오타 한 글자(1개개에)가 긴 문구 가운데 있어도 보이게
const 값창 = 80;
const 다른자리앞 = 20;

/**
 * 확인 문장 Fail 줄 끝에 붙이는 두 값 — ` (기대 "…" · 화면 "…")`. 참 · 거짓 · 숫자는 그대로 싣는다(기대 true · 화면 false 면 화면 문구가 기록에 없다는 뜻이다).
 * MDA 2026-12-09 확인 문장 Fail 의 실제 값이 Playwright 첨부에만 있어 AI 가 Fail 기록을 열지 않으면 기획서와 다름을 못 갈랐다(MDA-FN-COMPOSE-071 은 앱 오타인데 8번 실행했다).
 * 비밀값은 밖으로 나가는 자리(진행 기록 `가리기` · 업로드 `사유거르기`)가 가린다
 */
export function 값꼬리(a: 확인글): string {
  const 한줄 = (v: unknown) => (typeof v === 'string' ? v : (JSON.stringify(v) ?? String(v))).replace(/\s+/g, ' ');
  const [기대, 화면] = [한줄(a.expected), 한줄(a.actual)];
  let 같은 = 0;
  while (같은 < 기대.length && 기대[같은] === 화면[같은]) 같은++;
  const 시작 = typeof a.expected === 'string' && typeof a.actual === 'string' ? Math.max(0, 같은 - 다른자리앞) : 0;
  const 보기 = (v: unknown, 글: string) => {
    const 몸 = `${시작 > 0 ? '…' : ''}${글.slice(시작, 시작 + 값창)}${글.length > 시작 + 값창 ? '…' : ''}`;
    return typeof v === 'string' ? `"${몸}"` : 몸;
  };
  return ` (기대 ${보기(a.expected, 기대)} · 화면 ${보기(a.actual, 화면)})`;
}

/** `검증 실패: <문장>` 오류 줄이면 그 문장의 첫 Fail 확인에서 두 값을 붙인다. 다른 오류 · 두 값이 안 남은 확인은 그대로 둔다 */
export function 값붙이기(오류: string | null, 확인들: readonly 확인글[]): string | null {
  const 문장 = /^(?:Error: )?검증 실패: (.+)$/.exec(오류 ?? '')?.[1];
  if (오류 === null || 문장 === undefined) return 오류;
  const a = 확인들.find((x) => x.status === 'FAIL' && typeof x.statement === 'string' && x.statement.startsWith(문장));
  return a === undefined || !('actual' in a || 'expected' in a) ? 오류 : 오류 + 값꼬리(a);
}

/** 옛 꼴 케이스 한 회차의 확인들 — kit 이 절차마다 남긴 첨부(platform-step)에서 읽는다. trace 경계 첨부({ seq })와 못 읽는 첨부는 건너뛴다 */
export function 절차확인들(첨부들: readonly { name?: unknown; body?: unknown }[] | undefined): 확인글[] {
  return (첨부들 ?? []).flatMap((a) => {
    if (a.name !== STEP_ATTACHMENT || typeof a.body !== 'string') return [];
    try {
      const 절차 = JSON.parse(Buffer.from(a.body, 'base64').toString('utf8')) as { assertions?: unknown };
      return Array.isArray(절차.assertions) ? (절차.assertions as 확인글[]) : [];
    } catch {
      return [];
    }
  });
}

/** 확인 문장 Fail 줄에서 두 값을 뗀 것 — 같은 문장으로 빨간지 견줄 때 쓴다(화면 값이 회차마다 달라도 같은 문장이다) */
export const 값꼬리떼기 = (오류: string | null): string | null => 오류?.replace(/ \(기대 .* · 화면 .*\)$/, '') ?? null;

/**
 * 통째로 돈 프로시저 한 판에서 케이스 하나. 보류로 건너뛴 케이스는 초록이다(「다 초록(보류 건너뜀 포함)」).
 * 건너뜀은 가운데부터 돌 때(PLATFORM_START_CASE) 시작 케이스 앞이라 안 돈 것이다 — 판정이 아니라서 앞 기록의 판정을 물려받는다(프로시저판정)
 */
export interface 케이스판 {
  tcId: string;
  상태: '초록' | '빨강' | '막힘' | '건너뜀';
  /** 막힘일 때 막은 케이스 */
  막은?: string;
  오류: string | null;
  /** 입력이 필요한 케이스(kit 이 보류 사유를 달아 건너뜀) — 판정은 초록이지만 돌려 보기 집계에서는 돈 케이스로 안 센다 (AFX-F4-01 R5) */
  보류?: true;
  /** 그 케이스가 돈 [시작, 끝](epoch ms) — 같이 돌다 빨간 케이스와 그때 다른 디바이스에서 돈 줄을 맞춘다. kit 이 시각을 안 남겼으면 없다 */
  구간?: [number, number];
  /** 사라지는 문구 확인만 못 읽은 케이스의 그 문장 — 빨강으로 세지 않고 결과 요약에만 남긴다(5-stable-app.md "기다림" 3) */
  사라진문구?: string;
  /** 빨강 가운데 확인 문장이 하나도 판정되기 전에 오류로 깨진 것. 가운데부터 돈 판의 시작 케이스면 앞 케이스가 만들던 상태가 없어서일 수 있다(시작상태없음말) */
  확인전깨짐?: true;
  /** 빨강의 오류가 난 자리가 도우미 파일이면 그 경로(`tests/…/helpers/*.helper.ts`) — 3번 Fail 에 도우미 없이 다시 쓰게 한다(authoring-helper-rewrite) */
  도우미?: string;
}

// kit 이 보류 케이스에 다는 사유의 머리 — 공유 타입 `held` 칸
const 보류꼴 = /^(판정 불가|보류) — /;

interface 첨부글 {
  name?: unknown;
  body?: unknown;
}

/**
 * 마지막 회차의 kit 판정 첨부 — 같은 케이스를 다시 냈으면 뒤 것이다(끝 정리를 더한 판정). 재시도가 있으면 앞 회차 판정이 섞이지 않게 마지막 회차만 본다.
 * 첨부가 하나도 없으면(옛 꼴 · kit 이 판정 전에 죽음) undefined
 */
export function 케이스판읽기(회차들: readonly { attachments?: 첨부글[] }[] | undefined): 케이스판[] | undefined {
  const 판들 = new Map<string, 케이스판>();
  for (const a of 회차들?.at(-1)?.attachments ?? []) {
    if (a.name !== CASE_ATTACHMENT || typeof a.body !== 'string') continue;
    let r: { tcId?: unknown; status?: unknown; blockedBy?: unknown; startedAt?: unknown; finishedAt?: unknown; error?: { message?: unknown; stack?: unknown }; steps?: { assertions?: 확인글[] }[] };
    try {
      // Playwright json 리포터는 첨부 몸을 base64 로 싣는다
      r = JSON.parse(Buffer.from(a.body, 'base64').toString('utf8')) as typeof r;
    } catch {
      continue;
    }
    if (typeof r.tcId !== 'string') continue;
    const 말 = typeof r.error?.message === 'string' ? r.error.message : null;
    const 틀린문장 = (r.steps ?? []).flatMap((s) => s.assertions ?? []).find((x) => x.status === 'FAIL' && typeof x.statement === 'string')?.statement;
    // 값을 못 읽은 케이스(verify.unread)는 상태 NA · 사유 UNREAD 다. 확인을 못 한 것이라 Fail 처럼 "수정할 케이스" 빨강으로 센다 —
    // 다른 NA(보류 · 막힘 · 건너뜀)는 아래 갈래 그대로다. 오류 글은 읽기를 고칠 자리가 보이게 문장과 이유를 싣는다
    // verify.unread 가 마지막 NA 문장이다 — 앞의 verify.note(NA)를 고르면 엉뚱한 문장이 보인다
    const 못읽은 = (r.steps ?? []).flatMap((s) => s.assertions ?? []).filter((x) => x.status === 'NA' && typeof x.statement === 'string').at(-1);
    const 보류 = r.status !== 'PASS' && 말 !== null && 보류꼴.test(말);
    // 사라지는 문구 확인만 못 읽고 서버 확인은 Pass 면 고칠 것이 없다 — 다시 실행 · 보류로 보내면 정식 실행에서 서버 확인까지 빠진다
    const 사라진문구 = 말 === UNREAD ? 사라진문구만못읽음((r.steps ?? []).flatMap((s) => s.assertions ?? [])) : null;
    const 상태 = 말 === SKIPPED ? '건너뜀' : r.status === 'PASS' || 보류 || 사라진문구 !== null ? '초록' : 말 === BLOCKED ? '막힘' : '빨강';
    const [처음, 끝] = [Date.parse(String(r.startedAt)), Date.parse(String(r.finishedAt))];
    const 확인전깨짐 = 상태 === '빨강' && 말 !== null && 말 !== UNREAD && !/^(Error: )?검증 실패:/.test(첫줄(말)) && !(r.steps ?? []).some((s) => (s.assertions ?? []).some((x) => x.status === 'PASS' || x.status === 'FAIL'));
    const 도우미 = 상태 === '빨강' ? 도우미자리(r.error?.stack) : undefined;
    판들.set(r.tcId, {
      tcId: r.tcId,
      상태,
      ...(상태 === '막힘' && typeof r.blockedBy === 'string' ? { 막은: r.blockedBy } : {}),
      ...(보류 ? { 보류: true as const } : {}),
      ...(사라진문구 !== null ? { 사라진문구 } : {}),
      ...(Number.isFinite(처음) && Number.isFinite(끝) ? { 구간: [처음, 끝] as [number, number] } : {}),
      ...(확인전깨짐 ? { 확인전깨짐: true as const } : {}),
      ...(도우미 !== undefined ? { 도우미 } : {}),
      오류: 상태 !== '빨강' ? null : 말 === UNREAD ? 첫줄(`못 읽음: ${String(못읽은?.statement ?? '')}${typeof 못읽은?.actual === 'string' ? ` — ${못읽은.actual}` : ''}`) : 값붙이기(말 !== null ? 첫줄(말) : typeof 틀린문장 === 'string' ? `검증 실패: ${틀린문장}` : null, (r.steps ?? []).flatMap((s) => s.assertions ?? [])),
    });
  }
  return 판들.size === 0 ? undefined : [...판들.values()];
}

/**
 * 못 읽음 케이스마다 그 종류 값 파일이 생긴 장면 — 못 읽음 글(문장 · 이유)에 값 파일 종류 이름이 단어로 들었을 때만 붙인다. 붙일 것이 없으면 null.
 * 진행 메모의 "활성 인스턴스가 없어 못 읽음으로 남김" 결정을 AI 가 이어서 작성에서 그대로 따라 같은 못 읽음이 세 작성 내내 남았다(2026-12-03 16142~16144)
 */
export function 못읽음장면말(줄들: readonly (readonly [string, string | null])[], 자료: string | undefined): string | null {
  if (자료 === undefined) return null;
  const 장면들 = new Map<string, Set<string>>();
  const 길들 = new Map<string, string[]>();
  for (const f of 값파일들(자료)) {
    const 이름 = f.종류.split('@')[0]!;
    if (f.장면 === null || 이름 === '') continue;
    장면들.set(이름, (장면들.get(이름) ?? new Set()).add(f.장면));
    // 만든길은 케이스 준비 단계로 옮길 차례다 — 기록 파일 이름은 떼고 마지막 12걸음만(2026-12-03 #16145 풀에서 읽은 값을 맵에 들어가자마자 읽었다)
    const 길 = (f.만든길 ?? []).map((x) => x.replace(/ · game-play\/\S+$/, ''));
    길들.set(이름, [
      ...(길들.get(이름) ?? []),
      ...(f.꺼진채 === true ? [`  ${이름} 는 풀에서 꺼진 채만 읽었다(장면 ${f.장면}) — 켜진 채 만든 길이 없다. 지도 data.못만듦 에 이유가 있으면 보류 근거로 적고, 없으면 그 오브젝트가 생기는 행동으로 만들어 본다`] : []),
      ...(f.꺼진채 !== true && 길.length > 0 ? [`  ${이름} 만든길(${f.장면}): ${길.length > 12 ? '… → ' : ''}${길.slice(-12).join(' → ')}`] : []),
    ]);
  }
  // 만든길은 종류마다 한 번만 — 못 읽음 케이스 열이 같은 종류를 물면 같은 차례가 열 번 실린다
  const 걸린 = new Set<string>();
  const 붙일것 = 줄들.flatMap(([줄, 오류]) => {
    if (오류 === null || !오류.startsWith('못 읽음:')) return [];
    return [...장면들].filter(([이름]) => new RegExp(`(?<![\\p{L}\\p{N}_])${이름.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_])`, 'iu').test(오류)).map(([이름, 들]) => (걸린.add(이름), `- ${줄}: ${이름} 값 파일은 장면 ${[...들].join(' · ')} 에서 읽었다`));
  });
  if (붙일것.length === 0) return null;
  붙일것.push(...[...걸린].flatMap((이름) => 길들.get(이름) ?? []));
  const 머리 = '못 읽음 장면 — 작성 때 그 값이 있던 장면이다. 진행 메모 · 앞 결정에 "못 읽음으로 남김" 이 있어도 따르지 않는다. 그 장면에 들어가 그 오브젝트가 생긴 행동(맵 들어가기 · 웨이브 넘기기 · 놓기 · 심기 · 설치 · 소환 · 레벨 업)으로 만든 뒤 읽는다. 행동은 값 파일의 만든길(아래 줄 · 그 장면에 들어온 뒤 배우기가 부른 차례)을 준비 단계로 옮긴다. 만든길이 없으면 그 장면의 판 기록(game-play/)에서 본다';
  return [머리, ...붙일것].join('\n');
}

/** 프로시저 파일이면 `cases` 차례의 케이스 번호, 아니면 null. 글자를 먼저 봐 옛 꼴 파일은 구문 분석을 안 한다 */
export function 프로시저케이스들(글: string): string[] | null {
  return /\bdefineProcedure\s*\(/.test(글) ? (프로시저값읽기(글)?.케이스 ?? null) : null;
}

/** 파일마다 케이스 수 — 프로시저는 든 케이스 수, 옛 꼴은 1. 끝 검사 · 출력은 케이스로 센다. 파일마다 한 번만 읽는다 */
export function 케이스세기(글: (파일: string) => string): { 목록: (파일: string) => string[] | null; 수: (파일들: readonly string[]) => number } {
  const 맵 = new Map<string, string[] | null>();
  const 목록 = (f: string) => {
    if (!맵.has(f)) 맵.set(f, 프로시저케이스들(글(f)));
    return 맵.get(f)!;
  };
  return { 목록, 수: (파일들) => 파일들.reduce((합, f) => 합 + (목록(f)?.length ?? 1), 0) };
}

/** 케이스 하나의 판정 — 앞 케이스에 막혀 한 번도 못 돈 케이스는 막힘이다 */
export type 케이스판정 = 판정 | { 상태: '막힘'; 막은: string };

/**
 * 프로시저 파일의 케이스마다 판정과, 고르기에 쓰는 파일 판정. 빨간 케이스를 다른 폰 · 계정으로 다시 보는 것도 프로시저를 통째로 다시 돌려 케이스마다 견준다.
 * 막힌 판은 그 케이스가 안 돈 것으로 본다. 케이스 판을 못 남긴 판(폰 연결에서 죽음)은 모든 케이스에 그 판의 상태를 그대로 쓴다.
 * 가운데부터 돌아 건너뛴 케이스는 고치기 전 기록까지 거슬러 가장 늦은 판정을 그대로 쓴다 — 건너뛴 케이스를 실패로 읽어 둘째 다시 돌기가 처음부터 돌지 않게
 * 파일 판정은 다시 볼 케이스가 있으면 그 「다시」, 다 초록이면 초록, 아니면 끝난 것이다 — 막힘만 남아도 다시 돌지 않는다(고치기 전에는 또 막힌다).
 * `보류` 는 지금 파일에서 held 가 달린 케이스다 — 초록으로 본다
 */
export function 프로시저판정(케이스들: readonly string[], 판들: readonly 돌린판[] | undefined, 수정: number, 있는폰들: readonly string[], 계정들: readonly number[], 보류: ReadonlySet<string> = new Set()): { 파일: 판정; 케이스: [string, 케이스판정][] } {
  const 새판 = (판들 ?? []).filter((p) => Number.isFinite(p.시작) && p.시작 >= 수정);
  if (새판.length === 0) return { 파일: { 상태: '안돎' }, 케이스: 케이스들.map((t) => [t, { 상태: '안돎' }]) };
  const 늦은판 = 새판.reduce((a, b) => (b.시작 > a.시작 ? b : a));
  const 케이스 = 케이스들.map((tcId): [string, 케이스판정] => {
    // held 가 달린 케이스는 kit 이 건너뛰니 작성 판정은 Pass 로 센다 — held 줄만 단 파일은 다시 실행하지 않아 앞 기록의 빨강이 남아 있다(폰판정들)
    if (보류.has(tcId)) return [tcId, { 상태: '초록' }];
    const 한판들 = 새판.flatMap((p) => {
      const 자리 = { ...기록자리(p.기록), ...기록종류(p.기록), 시작: p.시작 };
      const k = p.케이스들?.find((x) => x.tcId === tcId);
      // 그 케이스의 판정 첨부가 없으면(kit 이 판정 전에 죽음) 그 판의 파일 상태를 쓴다 — 안 돈 케이스가 초록으로 남지 않게
      if (k === undefined) return [{ ...자리, 빨강: p.상태들.includes('unexpected'), 오류: p.오류 }];
      return k.상태 === '막힘' || k.상태 === '건너뜀' ? [] : [{ ...자리, 빨강: k.상태 === '빨강', 오류: k.오류 }];
    });
    if (한판들.length > 0) {
      const p = 판정하기(한판들, 있는폰들, 계정들);
      if (p.상태 !== '다시') return [tcId, p];
      // 다시 보기 대로 그 계정 · 다른 폰에서 프로시저를 처음부터 돌았는데 이 케이스가 앞 케이스에 막혀 판정을 못 남겼어도 다시 본 것이다.
      // 또 고르면 그 폰에서 또 막혀 끝없이 다시 보고, 다시 본 Fail 은 누적에 안 들어가 제외도 안 됐다(#1352 전. 지금은 앞 실행 하나당 두 번 넘게 다시 본 Fail 은 센다) (작성-기획서.md "두 번까지 다시 본다" · #16248 이 5번 다시 봤다).
      // 기준은 처음부터 돈 빨강 가운데 가장 늦은 것이다 — 그 뒤 가운데부터 돈 빨강이 다시 본 기록을 가리지 않게. 계정 다시 보기가 막혀 끝나면 계정 차이인지 모른 채 빨강이다
      const 빨간들 = 한판들.filter((x) => x.빨강);
      const 처음빨간 = 빨간들.filter((x) => x.가운데 !== true && x.순서 !== true);
      const 빨간 = (처음빨간.length > 0 ? 처음빨간 : 빨간들).reduce((a, b) => (b.시작 > a.시작 ? b : a));
      const 다시돎 = 새판.some((q) => {
        const 자리 = 기록자리(q.기록);
        const 종류 = 기록종류(q.기록);
        const 맞는자리 = 빨간.계정 !== p.계정 || (자리.폰 !== null && 자리.폰 !== 빨간.폰);
        return q.시작 > 빨간.시작 && !종류.가운데 && !종류.순서 && 자리.계정 === p.계정 && 맞는자리;
      });
      return [tcId, 다시돎 ? { 상태: '빨강', 오류: 빨간.오류 ?? '오류 글 없음' } : p];
    }
    const 늦은것 = 늦은판.케이스들?.find((x) => x.tcId === tcId);
    if (늦은것?.상태 === '막힘') return [tcId, { 상태: '막힘', 막은: 늦은것.막은 ?? '앞 케이스' }];
    if (!새판.some((p) => p.케이스들?.some((x) => x.tcId === tcId && x.상태 === '건너뜀'))) return [tcId, { 상태: '안돎' }];
    const 앞 = 늦은판정(판들 ?? [], tcId);
    return [tcId, 앞 === undefined ? { 상태: '안돎' } : 앞.상태 === '초록' ? { 상태: '초록' } : { 상태: '빨강', 오류: 앞.오류 ?? '오류 글 없음' }];
  });
  const 다시 = 케이스.find(([, p]) => p.상태 === '다시');
  if (다시 !== undefined) return { 파일: 다시[1] as 판정, 케이스 };
  // held 를 단 케이스에 막혔던 케이스는 이제 돌 수 있다 — held 줄만 단 파일은 내용이 안 바뀐 것으로 보니 여기서 다시 실행하게 한다.
  // 가장 늦은 판에서 kit 이 그 케이스를 이미 held 로 건너뛰었는데도 막혔으면 다시 실행해도 같다 — 끝없이 다시 고르지 않는다
  const 이미held = (t: string) => 늦은판.케이스들?.find((x) => x.tcId === t)?.보류 === true;
  if (케이스.some(([, p]) => p.상태 === '막힘' && 보류.has(p.막은) && !이미held(p.막은))) return { 파일: { 상태: '안돎' }, 케이스 };
  const 남은 = 케이스.find(([, p]) => p.상태 !== '초록');
  if (남은 === undefined) return { 파일: { 상태: '초록' }, 케이스 };
  const [t, p] = 남은;
  // 파일 판정은 고르기에만 쓴다 — 출력 · 끝 검사는 케이스 줄로 센다
  return { 파일: p.상태 === '막힘' || p.상태 === '안돎' ? { 상태: '빨강', 오류: `${t} 가 앞 케이스에 막혔다` } : p.상태 === '빨강' || p.상태 === '폰차이' || p.상태 === '계정차이' ? { ...p, 오류: `${t}: ${p.오류}` } : p, 케이스 };
}

/** 폰판정들 한 줄 — 프로시저 파일만 케이스 줄이 붙는다 */
export type 판정줄 = [파일: string, 판정: 판정, 케이스들?: [string, 케이스판정][]];

/** 앞 케이스에 막힌 케이스 꼬리 */
export const 막힌꼬리 = (p: 케이스판정): string => (p.상태 === '막힘' ? `(${p.막은} 에 막힘)` : '');

/** 돌려 보기 출력의 막힘 묶음 — 막힌 케이스는 못 돌려 본 것이라 남긴 채 끝내지 않는다. 없으면 null */
export function 막힘말(줄들: readonly [string, 케이스판정][]): string | null {
  const 막힘 = 줄들.filter(([, p]) => p.상태 === '막힘');
  if (막힘.length === 0) return null;
  const 머리 = `막힘 ${막힘.length}건 — 앞 케이스에 막혀 못 돌았다. 막은 케이스가 깨짐이면 고쳐 다시 돌리고, 값 다름이라 빨간 채 둘 것이면 그 케이스를 맨 뒤로(그래도 막히면 따로 프로시저로) 옮긴다`;
  return [머리, ...막힘.map(([f, p]) => `- ${f} ${막힌꼬리(p)}`)].join('\n');
}

/** 끝 검사 · 출력이 세는 단위 — 옛 꼴은 파일 하나가 케이스 하나, 프로시저는 케이스마다 `<파일> <케이스 번호>` */
export const 케이스줄들 = (줄들: readonly 판정줄[]): [string, 케이스판정][] =>
  줄들.flatMap(([파일, p, 케이스들]): [string, 케이스판정][] => (케이스들 === undefined ? [[파일, p]] : 케이스들.map(([t, k]) => [`${파일} ${t}`, k])));

/** 끝까지 못 돈 판 — 전체 시간 상한에 걸렸거나 도중에 꺼졌다. `혼자` 는 그 기록에 이 파일만 있었다(맨 먼저 돌았다) */
export interface 끊긴판 {
  기록: string;
  시작: number;
  혼자: boolean;
}

/**
 * 끊긴 뒤로 끝까지 돈 기록이 없는 프로시저. 먼저 — 다음 부름에서 그것만 폰마다 하나씩 혼자 돈다(Playwright 는 파일 이름 차례로 돌아 섞으면 맨 먼저가 안 된다).
 * 못끝냄 — 혼자 돌고도 끊겼다. 다시 돌려도 같아 AI 가 나눈다(프로시저 짜기 2).
 */
export function 끊긴프로시저들(대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 끊김: Map<string, 끊긴판[]>, 프로시저인가: (파일: string) => boolean): { 먼저: Set<string>; 못끝냄: Set<string> } {
  const 먼저 = new Set<string>();
  const 못끝냄 = new Set<string>();
  for (const [파일, 수정] of Object.entries(대상)) {
    if (!프로시저인가(파일)) continue;
    const 끊긴 = (끊김.get(파일) ?? []).filter((p) => p.시작 >= 수정).sort((a, b) => b.시작 - a.시작)[0];
    if (끊긴 === undefined || (판들.get(파일) ?? []).some((p) => p.시작 >= 끊긴.시작)) continue;
    // 가운데부터 돌려고 따로 띄운 판(`-12_1~` · `-12.1_1_순서~`)은 파일이 하나여도 혼자 돈 것이 아니다 — 맨 먼저 혼자 다시 돌 기회를 준다
    (끊긴.혼자 && !기록종류(끊긴.기록).가운데 ? 못끝냄 : 먼저).add(파일);
  }
  return { 먼저, 못끝냄 };
}
