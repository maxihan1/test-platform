// 작성 폰 돌려 보기를 팜 폰 여러 대로 나눈다 — 폰마다 계정 · 혼자 도는 케이스 · 빨간 케이스 다시 보기 · 덤 폰 잡기 (SPEC 도메인/작성 §3.6 「앱 화면」 「폰 여러 대로 나눠 돌린다」)
// 11-16 MTA #15522 는 543분 가운데 476분을 폰 한 대에서 케이스를 차례로 돌리는 데 썼다. 돌리는 쪽은 authoring-run3-game `폰실행`, 팜 부르기는 authoring-phone-farm 이다

import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { 기본역할, 출처 } from '@platform/kit/accounts';

import { type 돌린판, 닿는파일, 앱케이스나누기, 케이스파일읽기, 살필케이스 } from './authoring-gate3.js';
import { 바로닿는파일 } from './authoring-reach.js';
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
 * 순서는 같은 묶음 앞 케이스 탓인지 보려고 그 파일만 혼자 다시 돈 판(`_순서` — 초록이어도 앞 빨강을 지우지 않는다),
 * 먼저는 앞 부름 끝에 끊긴 프로시저를 맨 먼저 다시 돈 판(`_먼저` — 이것도 끊기면 한 번에 못 끝낸 프로시저다). 0 · 거짓이면 안 붙인다
 */
export const 묶음기록이름 = (머리: string, 번호: number, 폰: string, 계정: number, 꼬리: { 회?: number; 조?: number; 순서?: boolean; 먼저?: boolean } = {}): string =>
  `${머리}-${번호}${(꼬리.회 ?? 0) > 0 ? `.${꼬리.회}` : ''}${(꼬리.조 ?? 0) > 0 ? `_${꼬리.조}` : ''}${꼬리.순서 ? '_순서' : ''}${꼬리.먼저 ? '_먼저' : ''}~${폰}~${계정}`;

/** 기록 이름에서 폰 · 계정. 이 꼴 전의 기록(`gate3-app-3.json`)은 폰을 모르고 원래 계정이다. 멀티 디바이스 케이스는 폰 자리가 두 대(`첫+둘`)다 */
export function 기록자리(기록: string): { 폰: string | null; 계정: number } {
  const 맞음 = /~([A-Za-z0-9._:+-]{1,129})~(\d{1,2})\.json$/.exec(기록);
  return 맞음 === null ? { 폰: null, 계정: 1 } : { 폰: 맞음[1]!, 계정: Number(맞음[2]) };
}

/** 기록 이름의 꼬리 — 가운데부터 돈 판(`_1`)인가 · 순서 확인 판(`_순서`)인가 · 끊긴 프로시저를 맨 먼저 다시 돈 판(`_먼저`)인가 */
export function 기록종류(기록: string): { 가운데: boolean; 순서: boolean; 먼저: boolean } {
  const 앞 = 기록.replace(/\.json$/, '').split('~')[0]!;
  return { 가운데: /-\d+(?:\.\d+)?_\d+(?:_순서)?$/.test(앞), 순서: 앞.endsWith('_순서'), 먼저: 앞.endsWith('_먼저') };
}

/** 같은 머리 기록 가운데 다음 번호 — 옛 꼴 · 새 꼴 · 다시 띄운 차례(`.1` · `_1` · `_순서` · `_먼저`) · 끊겨 버린 기록을 다 센다 */
export function 다음기록번호(이름들: readonly string[], 머리: string): number {
  const 꼴 = new RegExp(`^${머리}-(\\d+)(?:[._][^~]*)?(?:~[^/]*)?\\.json`);
  return Math.max(0, ...이름들.map((n) => Number(꼴.exec(n)?.[1] ?? 0))) + 1;
}

export interface 한판 {
  폰: string | null;
  계정: number;
  빨강: boolean;
  시작: number;
  오류: string | null;
  /** 가운데부터 돈 판 — 디바이스끼리 견줄 때 안 쓴다 */
  가운데?: boolean;
  /** 순서 확인 판 — 같은 묶음 앞 케이스 탓인지 보려고 그 파일만 혼자 돈 판 */
  순서?: boolean;
  /** 빨간 판의 Fail 이 수정 없이 한 번 더 실행해 볼 이유인가(authoring-fail-why 다시볼이유). 비면 막지 않는다 */
  다시볼?: boolean;
}

/** 빨간 판의 Fail 이 다시 볼 이유인지 정하는 함수 — 판정을 부르는 쪽이 갈래 · 준비 명령 형태로 만든다(authoring-fail-why 다시볼판) */
export type 다시볼판정 = (f: Pick<돌린판, '오류' | '재료'>) => boolean;

/** 고친 뒤(고친 때 — 내용이 바뀐 때 뒤) 돈 판들 */
export const 한판들 = (판들: readonly 돌린판[] | undefined, 수정: number, 다시볼?: 다시볼판정): 한판[] =>
  (판들 ?? []).filter((p) => Number.isFinite(p.시작) && p.시작 >= 수정).map((p) => {
    const 빨강 = p.상태들.includes('unexpected');
    return { ...기록자리(p.기록), ...기록종류(p.기록), 빨강, 시작: p.시작, 오류: p.오류, ...(빨강 && 다시볼 !== undefined ? { 다시볼: 다시볼(p) } : {}) };
  });

export type 판정 =
  | { 상태: '안돎' }
  | { 상태: '초록' }
  | { 상태: '빨강'; 오류: string }
  | { 상태: '폰차이'; 빨간폰들: string[]; 오류: string }
  | { 상태: '계정차이'; 계정: number; 오류: string }
  | { 상태: '다시'; 계정: number; 뺄폰: string | null; 쓸폰?: string };

/**
 * 한 케이스의 지금 판정. 빨갛게 돈 것은 마지막 Fail 의 이유가 다시 볼 이유일 때만 수정 없이 한 번 다시 본다 —
 * ① 같은 계정으로 다른 폰: 초록이면 「폰차이」(빨강으로 센다 — 도우미가 그 폰 화면 갈래를 타야 한다).
 * ② 다른 폰이 없거나 그 계정을 다른 폰에서 못 쓰는데 「일반 회원 N」으로 돌았으면 원래 계정으로: 초록이면 「계정차이」(케이스 탓이 아니라 그 계정에 시드가 없다 — 빨강으로 안 센다).
 * 처음부터 돌아 값이 다르거나 못 읽은 Fail 은 다시 돌려도 거의 그대로라 다시 보지 않는다. 그런 Fail 이 수정 뒤에 하나라도 있으면 그 뒤 가운데부터 실행한 빨강도 다시 보지 않는다.
 * 빨강(가운데부터 실행한 것도) 뒤에 처음부터 다시 실행한 판(다른 폰 · 계정 · 혼자 · 순서 확인)이 있으면 한 번 본 것이다 (작성-기획서.md "빨간 케이스는 이유에 따라 한 번 다시 본다" · 진행판 AHI-F2-01).
 * 지금 다른 폰이 없거나 그 계정을 못 쓰면 ①을 건너뛴다. 끝 검사는 폰도 계정도 없이 불러 남은 「다시」를 빨강으로 본다
 * 폰 · 계정끼리는 처음부터 돈 판끼리만 견준다 — 가운데부터 돈 판은 앞 케이스를 건너뛰어 결과가 다를 수 있다(작성 §3.6 "검증" 3 · AFX-F4-01 R3).
 * 가운데부터 돈 빨강은 다른 자리에서 처음부터 돈 초록이 있으면 안 센다 — 정식 실행은 처음부터 돈다. 최종 확인이 다른 디바이스에서 처음부터 다시 본다.
 * 순서 확인 판(같은 디바이스에서 그 파일만 혼자)이 초록이면 같은 묶음 앞 케이스 탓이라 보통 빨강이다 — 정식 실행도 같은 차례로 돌아 빨갛다(작성 §3.6 "검증" 2 · R2)
 */
export function 판정하기(돈것: readonly 한판[], 있는폰들: readonly string[], 계정들: readonly number[]): 판정 {
  const 순서초록 = 돈것.filter((p) => p.순서 === true && !p.빨강);
  // 같은 폰 · 같은 계정으로 또 돌았으면 늦은 것만 본다 — 다시 돌려 초록이면 빨강이 아니다. 순서 확인 판의 초록은 앞 빨강을 지우지 않는다
  const 늦은것 = new Map<string, 한판>();
  for (const p of 돈것) {
    if (p.순서 === true && !p.빨강) continue;
    const 열쇠 = `${p.폰 ?? ''}\0${p.계정}`;
    if ((늦은것.get(열쇠)?.시작 ?? -Infinity) <= p.시작) 늦은것.set(열쇠, p);
  }
  const 판들 = [...늦은것.values()];
  if (판들.length === 0) return { 상태: '안돎' };
  const 견줄 = (p: 한판) => p.가운데 !== true;
  const 처음초록 = 판들.some((p) => !p.빨강 && 견줄(p));
  const 빨간 = 판들.filter((p) => p.빨강 && (견줄(p) || !처음초록));
  if (빨간.length === 0) return { 상태: '초록' };
  const 오류 = (p: 한판) => p.오류 ?? '오류 글 없음';
  const 순서빨강 = 빨간.find((r) => 순서초록.some((s) => s.폰 === r.폰 && s.계정 === r.계정 && s.시작 > r.시작));
  if (순서빨강 !== undefined) return { 상태: '빨강', 오류: `${오류(순서빨강)} (같은 디바이스에서 혼자는 초록 — 같은 묶음 앞 케이스 탓이거나 가끔 흔들리는 케이스)` };
  // 이 꼴 전 기록은 어느 폰인지 모른다 — 다른 폰으로 세지 않는다(같은 폰이었을 수 있다)
  const 다른폰인가 = (a: string | null, b: string | null) => a !== null && b !== null && a !== b;
  for (const r of 빨간.filter(견줄)) {
    if (판들.some((p) => !p.빨강 && 견줄(p) && p.계정 === r.계정 && 다른폰인가(p.폰, r.폰))) {
      const 빨간폰들 = [...new Set(빨간.filter((p) => 견줄(p) && p.계정 === r.계정 && p.폰 !== null).map((p) => p.폰!))];
      return { 상태: '폰차이', 빨간폰들, 오류: 오류(r) };
    }
  }
  if (판들.some((p) => !p.빨강 && 견줄(p) && p.계정 === 1) && 빨간.every((p) => p.계정 !== 1)) {
    const r = 빨간.at(-1)!;
    return { 상태: '계정차이', 계정: r.계정, 오류: 오류(r) };
  }
  const r = 빨간.reduce((a, b) => (b.시작 > a.시작 ? b : a));
  // 가운데부터 실행한 빨강을 처음부터 다시 실행한 것도 한 번이다. 다시 실행이 두 번이면 Fail 누적이 두 번째를 Fail 로 센다(authoring-proc-rerun 다시상한)
  const 다시돈 = 돈것.some((q) => 견줄(q) && 돈것.some((p) => p.빨강 && p.시작 < q.시작));
  // 가운데부터 돈 빨강은 이유와 상관없이 처음부터 한 번 본다 — 앞 케이스가 시작 상태를 안 만들어 난 Fail 일 수 있다
  if (돈것.some((p) => p.빨강 && 견줄(p) && p.다시볼 === false) || 다시돈) return { 상태: '빨강', 오류: 오류(r) };
  const 다른폰 = 있는폰들.some((p) => p !== r.폰);
  // 어느 계정으로든 다른 폰에서 처음부터 돌아 이미 빨갰으면 폰 탓이 아니다 — 폰 다시 보기는 한 폰에서만 처음부터 돈 케이스만. 다시 보기는 처음부터 돈다
  if (다른폰 && 계정들.includes(r.계정) && !판들.some((p) => 견줄(p) && 다른폰인가(p.폰, r.폰))) {
    // 다른 폰에서 가운데부터 돌아 초록이었으면 그 폰에서 처음부터 다시 본다 — 최종 확인의 첫 디바이스다(작성 §3.6 "검증" 3 · 정할 것 5)
    const 첫폰 = 판들.find((p) => !p.빨강 && !견줄(p) && p.계정 === r.계정 && 다른폰인가(p.폰, r.폰))?.폰 ?? null;
    return { 상태: '다시', 계정: r.계정, 뺄폰: r.폰, ...(첫폰 === null ? {} : { 쓸폰: 첫폰 }) };
  }
  // 계정 목록이 비었으면 다시 보지 않는다 — 테스트 수정 묶음은 파일마다 한 번만 실행한다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  if (계정들.includes(1) && r.계정 !== 1 && !판들.some((p) => 견줄(p) && p.계정 === 1)) return { 상태: '다시', 계정: 1, 뺄폰: null };
  return { 상태: '빨강', 오류: 오류(r) };
}

/**
 * 폰에서 돌릴 케이스 — 이번에 쓰거나 고친 케이스(`바뀐` 에 든 것)는 다 돌고, 바뀐 도우미로만 닿은 기존 케이스는 표본만 돈다(2026-11-16 사용자 「표본만」).
 * 표본은 「바뀐 파일 · 화면」 짝마다 1개 — 화면은 그 케이스가 바로 가져다 쓰는 Page Object · Component 다(도우미 너머 화면은 안 센다). 화면을 바로 안 쓰는 케이스는 「화면 없음」 한 칸이다.
 * 이번 케이스가 이미 지나는 짝은 더 안 고른다. 앞서 폰에서 빨갰던 기존 케이스(`꼭`)는 짝과 상관없이 돈다 — 빨강이 조용히 사라지지 않게.
 * 이미 돈 기존 케이스(`돈것`)를 먼저 표본으로 써서 부를 때마다 표본이 바뀌어 다시 도는 일을 줄인다. #15526 은 새 케이스 71개에 화면 부품을 고쳐 392개를 골라 열 시간이 넘었다
 */
export function 표본고르기(
  케이스들: readonly string[],
  바뀐: ReadonlySet<string>,
  닿음: (파일: string) => string[],
  바로: (파일: string) => string[],
  고름: { 꼭?: (파일: string) => boolean; 돈것?: (파일: string) => boolean } = {},
): { 표본: string[]; 뺀: string[] } {
  const 화면꼴 = /(^|\/)(pages|components)\//;
  const 짝들 = (f: string) => {
    const 화면들 = 바로(f).filter((p) => 화면꼴.test(p));
    return 닿음(f)
      .filter((p) => p !== f && 바뀐.has(p))
      .flatMap((h) => (화면들.length === 0 ? [''] : 화면들).map((s) => `${h}\0${s}`));
  };
  const 새것 = [...케이스들].filter((f) => 바뀐.has(f)).sort();
  const 덮은 = new Set(새것.flatMap(짝들));
  const 차례 = (f: string) => (고름.꼭?.(f) ? 0 : 고름.돈것?.(f) ? 1 : 2);
  const 기존 = [...케이스들].filter((x) => !바뀐.has(x)).sort((a, b) => 차례(a) - 차례(b) || a.localeCompare(b));
  const 표본: string[] = [];
  const 뺀: string[] = [];
  for (const f of 기존) {
    const 새짝 = 짝들(f).filter((k) => !덮은.has(k));
    if (새짝.length === 0 && 차례(f) !== 0) {
      뺀.push(f);
      continue;
    }
    for (const k of 새짝) 덮은.add(k);
    표본.push(f);
  }
  return { 표본: [...새것, ...표본].sort(), 뺀: 뺀.sort() };
}

/**
 * 이번 작성이 닿은 폰 케이스(android 선언)와 그 케이스 · 부품 가운데 가장 늦은 고친 때(내용이 바뀐 때 — `케이스파일읽기`) — 웹 돌려 보기 · 끝 검사와 같은 함수로 고른다.
 * 이번에 쓰거나 고친 케이스는 다 돌고, 바뀐 도우미로만 닿은 기존 케이스는 표본만 돈다(`표본고르기` — 뺀 것은 `뺀기존`).
 * **게임은 이번에 쓰거나 고친 케이스가 한 번 초록이었으면 가져다 쓰는 파일(도우미 · 화면 파일 등)을 고쳐도 다시 안 돈다**(2026-11-17 사용자 「우선 한번 다 돌고 빨간것만 수정」) — 그 케이스의 고친 때를 케이스 파일 것으로 돌려준다(`초록유지`). 기존 케이스 표본은 고친 뒤 다시 돈다.
 * 11-17 ARG #15649 는 공용 도우미를 고칠 때마다 초록이던 케이스까지 다시 돌아 75분 동안 114번을 돌려 서로 다른 케이스는 54건이었다. 빨갛던 케이스 · 아직 안 돈 케이스 · 케이스 파일을 고친 것은 지금처럼 다시 돈다.
 * 앱(`초록유지켜기` 거짓)은 고친 파일을 쓰는 초록 케이스도 다음 회차에 다시 돈다(2026-12-06 사용자) — MDA #16183 은 436건을 최종 확인까지 미뤘다가 거기서 61건이 회귀 실패로 한꺼번에 나와 회차를 20시간 넘게 반복했다
 */
export function 폰고르기(트리: string, 폴더: string, 바뀐: readonly string[], 판들: Map<string, 돌린판[]>, 결과폴더: string, 초록유지켜기 = true): { 대상: Record<string, number>; 뺀기존: string[]; 초록유지: string[] } {
  const 케이스들 = 케이스파일읽기(트리, 폴더, 결과폴더);
  const 바뀐테스트 = new Set(바뀐.filter((p) => p.startsWith('tests/')).map((p) => p.slice('tests/'.length)));
  const 볼것 = 살필케이스(케이스들, 바뀐테스트);
  // 앞서 폰에서 빨갰던 기존 케이스는 꼭 돌고, 고친 뒤 이미 돈 케이스를 표본으로 먼저 쓴다. 순서 확인 판의 초록은 앞 빨강을 지우지 않는다(판정하기와 같다)
  const 늦은 = (f: string) => (판들.get(f) ?? []).filter((p) => !기록종류(p.기록).순서).reduce<돌린판 | undefined>((a, b) => (a === undefined || b.시작 > a.시작 ? b : a), undefined);
  const { 표본, 뺀 } = 표본고르기(앱케이스나누기(케이스들, 볼것).앱, 바뀐테스트, 닿는파일(케이스들), 바로닿는파일(케이스들), {
    꼭: (f) => 늦은(f)?.상태들.includes('unexpected') === true,
    돈것: (f) => (늦은(f)?.시작 ?? -Infinity) >= (볼것[f] ?? Infinity),
  });
  const 자기때 = new Map(케이스들.map((f) => [f.경로, f.때]));
  const 초록유지: string[] = [];
  const 대상 = Object.fromEntries(
    표본.map((f) => {
      const 늦은수정 = 볼것[f]!;
      const 자기 = 자기때.get(f) ?? 늦은수정;
      const 돈 = 판들.get(f);
      // 이번에 쓰거나 고친 케이스가 부품을 고친 뒤 돈 기록이 없고, 케이스 파일을 마지막으로 고친 뒤의 기록이 다 초록이면 그 초록을 그대로 둔다.
      // 기존 케이스 표본은 지키지 않는다 — 그 짝에서 고친 부품을 폰에서 도는 것이 표본 하나뿐이다
      if (초록유지켜기 && 바뀐테스트.has(f) && 자기 < 늦은수정 && 한판들(돈, 늦은수정).length === 0 && 판정하기(한판들(돈, 자기), [], [1]).상태 === '초록') {
        초록유지.push(f);
        return [f, 자기];
      }
      return [f, 늦은수정];
    }),
  );
  return { 대상, 뺀기존: 뺀, 초록유지 };
}

/** 도우미 · 화면 파일을 고친 뒤 다시 안 돈 초록 케이스 줄 — 끝 검사(⚠️ 머리)와 돌려 보기 출력이 같이 쓴다 */
export const 초록유지말 = (수: number, 갈래: string): string =>
  `⚠️ 도우미 · 화면 파일을 고친 뒤 폰에서 다시 안 돈 초록 ${갈래} 케이스 ${수}개 — 한 번 초록이면 다시 돌리지 않는다. 정식 실행에서 다시 돈다`;

/** 표본으로 뺀 기존 케이스 줄 — 끝 검사(⚠️ 머리)와 돌려 보기 출력이 같이 쓴다. 안 돈 것을 초록으로 세지 않게 수를 남긴다 */
export const 표본말 = (뺀수: number, 돌수: number, 갈래: string): string =>
  `⚠️ 도우미가 바뀌었는데 폰에서 안 돈 기존 ${갈래} 케이스 ${뺀수}개 — 「바뀐 파일 · 케이스가 바로 쓰는 화면」 짝마다 표본 1개만 돈다(돌릴 것 ${돌수}개). 정식 실행에서 처음 돈다`;

/** 돌려 보기 출력 — 빨강 · 폰 차이 · 계정 차이를 묶음마다 머리 한 줄과 파일 줄로. `밑줄` 은 파일 줄마다 그 밑에 붙일 이유 줄이다(없으면 null) */
export function 판정말들(빨강: [string, 판정][], 폰차이: [string, 판정][], 계정차이: [string, 판정][], 이름: (폰: string) => string, 밑줄: (f: string, p: 판정) => string | null = () => null): string[] {
  const 묶음 = (머리: string, 것들: [string, 판정][], 줄: (f: string, p: 판정) => string) =>
    것들.length === 0 ? [] : [[머리, ...것들.flatMap(([f, p]) => [줄(f, p), 밑줄(f, p)]).filter((x) => x !== null)].join('\n')];
  return [
    ...묶음(`빨강 ${빨강.length}건`, 빨강, (f, p) => `- ${f}: ${p.상태 === '빨강' ? p.오류 : ''}`),
    ...묶음(`폰 차이 ${폰차이.length}건 — 다른 폰에서는 초록이다. 도우미가 그 폰 화면 갈래를 타게 고친다(폰을 살펴보려면 지금 폰을 놓고 \`hold --udid <그 폰>\`)`, 폰차이, (f, p) =>
      p.상태 === '폰차이' ? `- ${f} (${p.빨간폰들.map((x) => `${이름(x)} ${x}`).join(' · ')} 에서만 빨강): ${p.오류}` : '',
    ),
    ...묶음(`계정 차이 ${계정차이.length}건 — 원래 계정으로는 초록이다. 케이스를 고치지 않는다 — 그 계정에 시드가 없을 수 있어 결과 요약에 적는다`, 계정차이, (f, p) =>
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
