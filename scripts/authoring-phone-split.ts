// 작성 폰 돌려 보기를 팜 폰 여러 대로 나눈다 — 폰마다 계정 · 혼자 도는 케이스 · Fail 한 케이스 다시 보기 · 덤 폰 잡기 (SPEC 도메인/작성 §3.6 「앱 화면」 「폰 여러 대로 나눠 돌린다」)
// 11-16 MTA #15522 는 543분 가운데 476분을 폰 한 대에서 케이스를 차례로 돌리는 데 썼다. 돌리는 쪽은 authoring-run3-game `폰실행`, 팜 부르기는 authoring-phone-farm 이다

import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { 기본역할, 출처 } from '@platform/kit/accounts';

import type { 구간 } from './authoring-file-times.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 동시계정번호, 일회용역할 } from './authoring-roles.js';

type 계정줄 = { baseUrl?: unknown; role?: unknown; loginId?: unknown; loginPassword?: unknown };

function 계정줄들(글: string | undefined): 계정줄[] {
  try {
    const 값: unknown = JSON.parse(글 || '[]');
    return Array.isArray(값) ? 값.filter((a): a is 계정줄 => typeof a === 'object' && a !== null) : [];
  } catch {
    return [];
  }
}

const 찬계정 = (a: 계정줄) => typeof a.loginId === 'string' && a.loginId !== '' && typeof a.loginPassword === 'string' && a.loginPassword !== '';

/**
 * 이 앱 줄에서 나눠 쓸 계정 번호 — 1 은 원래 일반 회원, 그 뒤는 같은 줄의 「일반 회원 N」(아이디 · 비밀번호가 다 있고 앞에서 고른 계정과 아이디가 다를 때만).
 * 원래 일반 회원이 없으면 [1] 하나다 — 나눌 기준 계정이 없다
 */
export function 계정번호들(계정글: string | undefined, 주소: string): number[] {
  const 줄 = 계정줄들(계정글).filter((a) => 출처(a.baseUrl) === 출처(주소) && 찬계정(a));
  const 원래 = 줄.find((a) => a.role === 기본역할);
  if (원래 === undefined) return [1];
  // 같은 아이디는 한 번만 — 「일반 회원 2」와 「일반 회원 3」이 같은 계정이면 두 폰이 한 계정으로 돈다
  const 본아이디 = new Set([원래.loginId]);
  const 번호들: number[] = [];
  for (const a of 줄.map((x) => ({ x, n: typeof x.role === 'string' ? 동시계정번호(x.role) : null })).sort((l, r) => (l.n ?? 0) - (r.n ?? 0))) {
    if (a.n === null || 본아이디.has(a.x.loginId) || 번호들.includes(a.n)) continue;
    본아이디.add(a.x.loginId);
    번호들.push(a.n);
  }
  return [1, ...번호들];
}

/** k 번 묶음이 kit 에 넘길 계정 글 — 그 줄의 일반 회원 자리에 「일반 회원 k」 계정을 넣는다. 1 이거나 그 계정이 없으면 그대로 */
export function 묶음계정글(계정글: string | undefined, 주소: string, k: number): string | undefined {
  if (k === 1) return 계정글;
  const 줄들 = 계정줄들(계정글);
  const 같은줄 = (a: 계정줄) => 출처(a.baseUrl) === 출처(주소);
  const 원래 = 줄들.find((a) => 같은줄(a) && a.role === 기본역할 && 찬계정(a));
  // 계정번호들과 같은 줄을 고른다 — 빈 줄 · 원래와 같은 아이디가 먼저 있어도 건너뛴다
  const 덤 = 줄들.find((a) => 같은줄(a) && 찬계정(a) && a.loginId !== 원래?.loginId && typeof a.role === 'string' && 동시계정번호(a.role) === k);
  if (덤 === undefined) return 계정글;
  return JSON.stringify([{ ...덤, role: 기본역할 }, ...줄들.filter((a) => !(같은줄(a) && a.role === 기본역할))]);
}

/**
 * 일반 회원 · 일회용 · 폰마다 계정 밖의 역할(관리자 같은)을 쓰는 케이스 — 서버 전체를 바꿀 수 있어 다른 폰이 쉴 때 혼자 돈다.
 * 케이스 글자의 `account: '<역할>'` 로 본다 — 작성 규칙이 역할을 글자로 적게 한다(`tpx-cases` 5-writing). 상수로 적은 역할은 못 본다
 */
export function 혼자도나(글: string): boolean {
  return [...글.matchAll(/\baccount:\s*(['"`])(.*?)\1/g)].some(([, , 역할 = '']) => {
    const r = 역할.trim();
    return r !== '' && r !== 기본역할 && !일회용역할.test(r) && 동시계정번호(r) === null;
  });
}

/**
 * 기록 이름 — 어느 폰 · 몇 번 계정으로 돌았는지 이름에 싣는다. 번호는 부름 하나에 하나다(바퀴 수 — 작성 §3.6 "돌려 보기" · AFX-F4-01 R6).
 * 회는 한 부름에서 같은 폰 · 같은 계정으로 Playwright 를 다시 띄운 차례(프로시저마다 따로 띄운다 · 혼자 다시 돌기 — `.1`), 조는 가운데부터 도는 프로시저를 띄운 판(`_1` — kit 의 시작 케이스가 부름 하나에 하나다),
 * 순서는 같은 묶음 앞 케이스 탓인지 보려고 그 파일만 혼자 다시 돈 판(`_순서` — Pass 여도 앞 Fail 을 지우지 않는다),
 * 먼저는 앞 부름 끝에 끊긴 프로시저를 맨 먼저 다시 돈 판(`_먼저` — 이것도 끊기면 한 번에 못 끝낸 프로시저다). 0 · 거짓이면 안 붙인다
 */
export const 묶음기록이름 = (머리: string, 번호: number, 폰: string, 계정: number, 꼬리: { 회?: number; 조?: number; 순서?: boolean; 먼저?: boolean } = {}): string =>
  `${머리}-${번호}${(꼬리.회 ?? 0) > 0 ? `.${꼬리.회}` : ''}${(꼬리.조 ?? 0) > 0 ? `_${꼬리.조}` : ''}${꼬리.순서 ? '_순서' : ''}${꼬리.먼저 ? '_먼저' : ''}~${폰}~${계정}`;

/** 기록 이름에서 폰 · 계정. 이 형태 전의 기록(`gate3-app-3.json`)은 폰을 모르고 원래 계정이다. 멀티 디바이스 케이스는 폰 자리가 두 대(`첫+둘`)다 */
export function 기록자리(기록: string): { 폰: string | null; 계정: number } {
  const 맞음 = /~([A-Za-z0-9._:+-]{1,129})~(\d{1,2})\.json$/.exec(기록);
  return 맞음 === null ? { 폰: null, 계정: 1 } : { 폰: 맞음[1]!, 계정: Number(맞음[2]) };
}

/** 기록 이름의 꼬리 — 가운데부터 돈 판(`_1`)인가 · 순서 확인 판(`_순서`)인가 · 끊긴 프로시저를 맨 먼저 다시 돈 판(`_먼저`)인가 */
export function 기록종류(기록: string): { 가운데: boolean; 순서: boolean; 먼저: boolean } {
  const 앞 = 기록.replace(/\.json$/, '').split('~')[0]!;
  return { 가운데: /-\d+(?:\.\d+)?_\d+(?:_순서)?$/.test(앞), 순서: 앞.endsWith('_순서'), 먼저: 앞.endsWith('_먼저') };
}

/** 같은 머리 기록 가운데 다음 번호 — 옛 형태 · 새 형태 · 다시 띄운 차례(`.1` · `_1` · `_순서` · `_먼저`) · 끊겨 버린 기록을 다 센다 */
export function 다음기록번호(이름들: readonly string[], 머리: string): number {
  const 형태 = new RegExp(`^${머리}-(\\d+)(?:[._][^~]*)?(?:~[^/]*)?\\.json`);
  return Math.max(0, ...이름들.map((n) => Number(형태.exec(n)?.[1] ?? 0))) + 1;
}

export interface 한판 {
  폰: string | null;
  계정: number;
  빨강: boolean;
  시작: number;
  오류: string | null;
  /** 가운데부터 돈 판 — 디바이스끼리 비교할 때 안 쓴다 */
  가운데?: boolean;
  /** 순서 확인 판 — 같은 묶음 앞 케이스 탓인지 보려고 그 파일만 혼자 돈 판 */
  순서?: boolean;
  /** Fail 한 판의 Fail 이 수정 없이 한 번 더 실행해 볼 이유인가(authoring-fail-why 다시볼이유). 비면 막지 않는다 */
  다시볼?: boolean;
}

/** Fail 한 판의 Fail 이 다시 볼 이유인지 정하는 함수 — 판정을 부르는 쪽이 종류 · 준비 명령 형태로 만든다(authoring-fail-why 다시볼판) */
export type 다시볼판정 = (f: Pick<돌린판, '오류' | '재료'>) => boolean;

/** 고친 뒤(고친 때 — 내용이 바뀐 때 뒤) 돈 판들 */
export const 한판들 = (판들: readonly 돌린판[] | undefined, 수정: number, 다시볼?: 다시볼판정): 한판[] =>
  (판들 ?? []).filter((p) => Number.isFinite(p.시작) && p.시작 >= 수정).map((p) => {
    const 빨강 = p.상태들.includes('unexpected');
    return { ...기록자리(p.기록), ...기록종류(p.기록), 빨강, 시작: p.시작, 오류: p.오류, ...(빨강 && 다시볼 !== undefined ? { 다시볼: 다시볼(p) } : {}) };
  });

/**
 * 이전 내용으로 복원한 파일을 판정할 고친 때와 판들. 지금과 같은 내용이던 구간(`옛` · authoring-file-times `내용기록`)에 돈 판이 있으면 그 판들과 지금 내용으로 돈 판을 같이 본다.
 * 고친 때는 판이 있는 구간 가운데 가장 앞 구간의 시작이고, 그 뒤 다른 내용일 때 돈 판은 뺀다. 그 앞 판은 그대로 둔다(가운데부터 실행해 건너뛴 케이스의 앞 판정).
 * 그때 Fail 을 지금 다른 디바이스로 다시 본 판도 같은 내용이라 같이 판정해 디바이스 차이를 가린다 (작성 하네스 개선 8번 · 작성-운영.md "이전 내용으로 복원하면 그 내용일 때 결과를 쓴다")
 */
export function 그때로(수정: number, 옛: readonly 구간[], 판들: readonly 돌린판[] = []): { 수정: number; 판들: readonly 돌린판[] } {
  const 안 = (t: number) => 옛.some(([s, e]) => t >= s && t < e);
  const 처음 = Math.min(...판들.map((p) => p.시작).filter(안));
  if (!(처음 < 수정)) return { 수정, 판들 };
  const 첫 = 옛.find(([s, e]) => 처음 >= s && 처음 < e)![0];
  return { 수정: 첫, 판들: 판들.filter((p) => !(p.시작 >= 첫 && p.시작 < 수정) || 안(p.시작)) };
}

/** 판정에만 쓰는 대상 · 판들. 파일마다 `그때로` 를 적용한다. `쓴` 은 그 내용일 때 판으로 판정하는 파일이다. 받은 대상 · 판들은 그대로 둔다 */
export function 옛판으로(
  대상: Readonly<Record<string, number>>,
  판들: ReadonlyMap<string, 돌린판[]>,
  옛: Readonly<Record<string, readonly 구간[]>>,
): { 대상: Record<string, number>; 판들: Map<string, 돌린판[]>; 쓴: string[] } {
  const 새대상 = { ...대상 };
  const 새판들 = new Map(판들);
  const 쓴: string[] = [];
  for (const [f, 수정] of Object.entries(대상)) {
    const 그때 = 그때로(수정, 옛[f] ?? [], 판들.get(f));
    if (그때.수정 >= 수정) continue;
    새대상[f] = 그때.수정;
    새판들.set(f, [...그때.판들]);
    쓴.push(f);
  }
  return { 대상: 새대상, 판들: 새판들, 쓴: 쓴.sort() };
}

export type 판정 =
  | { 상태: '안돎' }
  | { 상태: '초록' }
  | { 상태: '빨강'; 오류: string }
  | { 상태: '폰차이'; 빨간폰들: string[]; 오류: string }
  | { 상태: '계정차이'; 계정: number; 오류: string }
  | { 상태: '다시'; 계정: number; 뺄폰: string | null; 쓸폰?: string };

/**
 * 한 케이스의 지금 판정. Fail 로 돈 것은 마지막 Fail 의 이유가 다시 볼 이유일 때만 수정 없이 한 번 다시 본다 —
 * ① 같은 계정으로 다른 폰: Pass 면 「폰차이」(Fail 로 센다 — 도우미가 그 폰 화면 분기를 타야 한다).
 * ② 다른 폰이 없거나 그 계정을 다른 폰에서 못 쓰는데 「일반 회원 N」으로 돌았으면 원래 계정으로: Pass 면 「계정차이」(케이스 탓이 아니라 그 계정에 시드가 없다 — Fail 로 안 센다).
 * 처음부터 돌아 값이 다르거나 못 읽은 Fail 은 다시 돌려도 거의 그대로라 다시 보지 않는다. 그런 Fail 이 수정 뒤에 하나라도 있으면 그 뒤 가운데부터 실행한 Fail 도 다시 보지 않는다.
 * Fail(가운데부터 실행한 것도) 뒤에 처음부터 다시 실행한 판(다른 폰 · 계정 · 혼자 · 순서 확인)이 있으면 한 번 본 것이다 (작성-기획서.md "Fail 한 케이스는 이유에 따라 한 번 다시 본다" · 진행판 AHI-F2-01).
 * 지금 다른 폰이 없거나 그 계정을 못 쓰면 ①을 건너뛴다. 끝 검사는 폰도 계정도 없이 불러 남은 「다시」를 Fail 로 본다
 * 폰 · 계정끼리는 처음부터 돈 판끼리만 비교한다 — 가운데부터 돈 판은 앞 케이스를 건너뛰어 결과가 다를 수 있다(작성 §3.6 "검증" 3 · AFX-F4-01 R3).
 * 가운데부터 돈 Fail 은 다른 자리에서 처음부터 돈 Pass 가 있으면 안 센다 — 정식 실행은 처음부터 돈다. 최종 확인이 다른 디바이스에서 처음부터 다시 본다.
 * 순서 확인 판(같은 디바이스에서 그 파일만 혼자)이 Pass 면 같은 묶음 앞 케이스 탓이라 보통 Fail 이다 — 정식 실행도 같은 차례로 돌아 Fail 이다(작성 §3.6 "검증" 2 · R2)
 */
export function 판정하기(돈것: readonly 한판[], 있는폰들: readonly string[], 계정들: readonly number[]): 판정 {
  const 순서초록 = 돈것.filter((p) => p.순서 === true && !p.빨강);
  // 같은 폰 · 같은 계정으로 또 돌았으면 늦은 것만 본다 — 다시 돌려 Pass 면 Fail 이 아니다. 순서 확인 판의 Pass 는 앞 Fail 을 지우지 않는다
  const 늦은것 = new Map<string, 한판>();
  for (const p of 돈것) {
    if (p.순서 === true && !p.빨강) continue;
    const 열쇠 = `${p.폰 ?? ''}\0${p.계정}`;
    if ((늦은것.get(열쇠)?.시작 ?? -Infinity) <= p.시작) 늦은것.set(열쇠, p);
  }
  const 판들 = [...늦은것.values()];
  if (판들.length === 0) return { 상태: '안돎' };
  const 비교할 = (p: 한판) => p.가운데 !== true;
  const 처음초록 = 판들.some((p) => !p.빨강 && 비교할(p));
  const 빨간 = 판들.filter((p) => p.빨강 && (비교할(p) || !처음초록));
  if (빨간.length === 0) return { 상태: '초록' };
  const 오류 = (p: 한판) => p.오류 ?? '오류 글 없음';
  const 순서빨강 = 빨간.find((r) => 순서초록.some((s) => s.폰 === r.폰 && s.계정 === r.계정 && s.시작 > r.시작));
  if (순서빨강 !== undefined) return { 상태: '빨강', 오류: `${오류(순서빨강)} (같은 디바이스에서 혼자는 Pass — 같은 묶음 앞 케이스 탓이거나 가끔 흔들리는 케이스)` };
  // 이 형태 전 기록은 어느 폰인지 모른다 — 다른 폰으로 세지 않는다(같은 폰이었을 수 있다)
  const 다른폰인가 = (a: string | null, b: string | null) => a !== null && b !== null && a !== b;
  for (const r of 빨간.filter(비교할)) {
    if (판들.some((p) => !p.빨강 && 비교할(p) && p.계정 === r.계정 && 다른폰인가(p.폰, r.폰))) {
      const 빨간폰들 = [...new Set(빨간.filter((p) => 비교할(p) && p.계정 === r.계정 && p.폰 !== null).map((p) => p.폰!))];
      return { 상태: '폰차이', 빨간폰들, 오류: 오류(r) };
    }
  }
  if (판들.some((p) => !p.빨강 && 비교할(p) && p.계정 === 1) && 빨간.every((p) => p.계정 !== 1)) {
    const r = 빨간.at(-1)!;
    return { 상태: '계정차이', 계정: r.계정, 오류: 오류(r) };
  }
  const r = 빨간.reduce((a, b) => (b.시작 > a.시작 ? b : a));
  // 가운데부터 실행한 Fail 을 처음부터 다시 실행한 것도 한 번이다. 다시 실행이 두 번이면 Fail 누적이 두 번째를 Fail 로 센다(authoring-proc-rerun 다시상한)
  const 다시돈 = 돈것.some((q) => 비교할(q) && 돈것.some((p) => p.빨강 && p.시작 < q.시작));
  // 가운데부터 돈 Fail 은 이유와 상관없이 처음부터 한 번 본다 — 앞 케이스가 시작 상태를 안 만들어 난 Fail 일 수 있다
  if (돈것.some((p) => p.빨강 && 비교할(p) && p.다시볼 === false) || 다시돈) return { 상태: '빨강', 오류: 오류(r) };
  const 다른폰 = 있는폰들.some((p) => p !== r.폰);
  // 어느 계정으로든 다른 폰에서 처음부터 돌아 이미 Fail 했으면 폰 탓이 아니다 — 폰 다시 보기는 한 폰에서만 처음부터 돈 케이스만. 다시 보기는 처음부터 돈다
  if (다른폰 && 계정들.includes(r.계정) && !판들.some((p) => 비교할(p) && 다른폰인가(p.폰, r.폰))) {
    // 다른 폰에서 가운데부터 돌아 Pass 였으면 그 폰에서 처음부터 다시 본다 — 최종 확인의 첫 디바이스다(작성 §3.6 "검증" 3 · 정할 것 5)
    const 첫폰 = 판들.find((p) => !p.빨강 && !비교할(p) && p.계정 === r.계정 && 다른폰인가(p.폰, r.폰))?.폰 ?? null;
    return { 상태: '다시', 계정: r.계정, 뺄폰: r.폰, ...(첫폰 === null ? {} : { 쓸폰: 첫폰 }) };
  }
  // 계정 목록이 비었으면 다시 보지 않는다 — 테스트 수정 묶음은 파일마다 한 번만 실행한다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  if (계정들.includes(1) && r.계정 !== 1 && !판들.some((p) => 비교할(p) && p.계정 === 1)) return { 상태: '다시', 계정: 1, 뺄폰: null };
  return { 상태: '빨강', 오류: 오류(r) };
}

/** 도우미 · 화면 파일을 고친 뒤 다시 안 돈 Pass 케이스 줄 — 끝 검사(⚠️ 머리)와 돌려 보기 출력이 같이 쓴다 */
export const 초록유지말 = (수: number, 종류: string): string =>
  `⚠️ 도우미 · 화면 파일을 고친 뒤 폰에서 다시 안 돈 Pass ${종류} 케이스 ${수}개 — 한 번 Pass 면 다시 돌리지 않는다. 정식 실행에서 다시 돈다`;

/** 표본으로 뺀 기존 케이스 줄 — 끝 검사(⚠️ 머리)와 돌려 보기 출력이 같이 쓴다. 안 돈 것을 Pass 로 세지 않게 수를 남긴다 */
export const 표본말 = (뺀수: number, 돌수: number, 종류: string): string =>
  `⚠️ 도우미가 바뀌었는데 폰에서 안 돈 기존 ${종류} 케이스 ${뺀수}개 — 「바뀐 파일 · 케이스가 바로 쓰는 화면」 짝마다 표본 1개만 돈다(돌릴 것 ${돌수}개). 정식 실행에서 처음 돈다`;

/** 돌려 보기 출력 — Fail · 폰 차이 · 계정 차이를 묶음마다 머리 한 줄과 파일 줄로. `밑줄` 은 파일 줄마다 그 밑에 붙일 이유 줄이다(없으면 null) */
export function 판정말들(빨강: [string, 판정][], 폰차이: [string, 판정][], 계정차이: [string, 판정][], 이름: (폰: string) => string, 밑줄: (f: string, p: 판정) => string | null = () => null): string[] {
  const 묶음 = (머리: string, 것들: [string, 판정][], 줄: (f: string, p: 판정) => string) =>
    것들.length === 0 ? [] : [[머리, ...것들.flatMap(([f, p]) => [줄(f, p), 밑줄(f, p)]).filter((x) => x !== null)].join('\n')];
  return [
    ...묶음(`Fail ${빨강.length}건`, 빨강, (f, p) => `- ${f}: ${p.상태 === '빨강' ? p.오류 : ''}`),
    ...묶음(`폰 차이 ${폰차이.length}건 — 다른 폰에서는 Pass 다. 도우미가 그 폰 화면 분기를 타게 고친다(폰을 살펴보려면 지금 폰을 놓고 \`hold --udid <그 폰>\`)`, 폰차이, (f, p) =>
      p.상태 === '폰차이' ? `- ${f} (${p.빨간폰들.map((x) => `${이름(x)} ${x}`).join(' · ')} 에서만 Fail): ${p.오류}` : '',
    ),
    ...묶음(`계정 차이 ${계정차이.length}건 — 원래 계정으로는 Pass 다. 케이스를 고치지 않는다 — 그 계정에 시드가 없을 수 있어 결과 요약에 적는다`, 계정차이, (f, p) =>
      p.상태 === '계정차이' ? `- ${f} (일반 회원 ${p.계정}): ${p.오류}` : '',
    ),
  ];
}

/** 이번에 돌릴 일 — 처음 도는 것은 계정 · 폰을 가리지 않고, 다시 보기는 계정이 정해지고 한 폰을 뺀다(쓸폰이 있으면 그 폰에서 돈다). 멀티는 디바이스 두 대로 도는 케이스다 */
export interface 일 {
  파일: string;
  계정: number | null;
  뺄폰: string | null;
  쓸폰?: string;
  혼자: boolean;
  멀티: boolean;
}

/** 디바이스 한 대 · 계정 하나로 띄울 파일들 — 짜는 것은 authoring-phone-plan `묶음으로` 다. 멀티 디바이스 케이스는 폰 자리가 두 대(`첫+둘`)다 */
export interface 묶음 {
  폰: string;
  계정: number;
  파일들: string[];
}

/** 결과를 못 낸 덤 폰 · 폰마다 계정 목록 — 결과 폴더 `phone-split-off.txt` 의 「폰 계정」 줄(없는 쪽은 -) */
const 끈묶음파일 = (결과폴더: string) => join(결과폴더, 'phone-split-off.txt');
export function 끈묶음읽기(결과폴더: string): { 폰들: Set<string>; 계정들: Set<number> } {
  const 줄들 = existsSync(끈묶음파일(결과폴더)) ? readFileSync(끈묶음파일(결과폴더), 'utf8').split('\n') : [];
  const 쌍 = 줄들.map((l) => l.trim().split(/\s+/)).filter((x) => x.length === 2);
  return { 폰들: new Set(쌍.map(([p]) => p!).filter((p) => p !== '-')), 계정들: new Set(쌍.map(([, k]) => Number(k)).filter((k) => k >= 2)) };
}
export function 끈묶음적기(결과폴더: string, 폰: string | null, 계정: number | null): void {
  if (폰 === null && 계정 === null) return;
  appendFileSync(끈묶음파일(결과폴더), `${폰 ?? '-'} ${계정 ?? '-'}\n`);
}
