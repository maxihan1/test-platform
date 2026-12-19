// kit 이 남긴 단계 · 확인에서 Fail 의 재료를 읽는다 — 첫 Fail 확인의 원본과 두 값, 그 단계의 사진 · API 요청과 응답 (도메인/작성-에이전트 §3.6 "Fail 기록" · "오류 줄의 두 값")

import { STEP_ATTACHMENT } from '@platform/kit/protocol';

/** verify 가 결과에 남긴 확인 한 줄(packages/kit/src/runtime/verify.ts) */
export interface 확인글 {
  statement?: unknown;
  status?: unknown;
  actual?: unknown;
  expected?: unknown;
  /** 시작 상태(전제)를 보는 확인 — Fail 이면 kit 이 그 케이스를 그 자리에서 끝낸다 */
  blocker?: unknown;
}

/** kit 이 남긴 단계 하나 — 프로시저는 케이스 판정 첨부의 steps, 옛 형태 파일은 단계마다 첨부(platform-step) */
export interface 단계글 {
  status?: unknown;
  screenshotPath?: unknown;
  assertions?: 확인글[];
  /** API 를 부른 단계의 마지막 요청과 응답. kit 이 비밀을 가린 뒤 남긴다(packages/kit/src/runtime/http.ts) */
  httpTrace?: unknown;
}

/** Fail 의 재료 — 첫 Fail 확인의 원본(오류 줄의 두 값은 80자로 잘린다)과 Fail 한 첫 단계의 사진. 화면 파일은 사진과 같은 폴더에 있다 */
export interface Fail재료 {
  확인?: 확인글;
  사진?: string;
  /** Fail 한 첫 단계의 마지막 요청과 응답 한 줄. API 는 사진이 없어 이것을 본다 */
  요청?: string;
}

export function 첫Fail(단계들: readonly 단계글[]): Fail재료 {
  const 확인 = 단계들.flatMap((s) => s.assertions ?? []).find((a) => a.status === 'FAIL' && typeof a.statement === 'string');
  const 사진 = 단계들.find((s) => s.status === 'FAIL' && typeof s.screenshotPath === 'string')?.screenshotPath;
  // 처음 Fail 한 단계의 요청만 싣는다. 그 단계가 요청을 안 불렀는데 뒤 단계 요청을 실으면 엉뚱한 요청을 수정하게 된다
  const 요청 = 요청응답말(단계들.find((s) => s.status === 'FAIL')?.httpTrace);
  return { ...(확인 === undefined ? {} : { 확인 }), ...(typeof 사진 === 'string' ? { 사진 } : {}), ...(요청 === null ? {} : { 요청 }) };
}

const 본문상한 = 120;

/**
 * 단계 요청 기록 한 건을 한 줄로 만든다(`POST /api/v2/media · 인증 있음 → 422 {"error":"…"}`). 형태가 아니면 null.
 * 인증은 kit 이 값을 가린 헤더(********)가 있으면 있음이다. 빈 `Bearer ` 도 가려져 있음으로 보인다.
 * 2xx 본문은 싣지 않는다. 정식 실행 기록에서 메일 주소가 든 본문은 2xx 뿐이었다. 비었을 때(`[]` · `{}`)만 적는다
 */
export function 요청응답말(기록: unknown): string | null {
  const { request: 요, response: 응 } = (기록 ?? {}) as { request?: { method?: unknown; url?: unknown; headers?: unknown }; response?: { status?: unknown; body?: unknown } };
  if (typeof 요?.method !== 'string' || typeof 요.url !== 'string' || typeof 응?.status !== 'number') return null;
  let 경로 = 요.url;
  try {
    const u = new URL(요.url, 'http://x');
    경로 = u.pathname + u.search;
  } catch {
    // 주소로 못 읽으면 적힌 그대로 둔다
  }
  const 인증 = Object.values(typeof 요.headers === 'object' && 요.headers !== null ? 요.headers : {}).some((v) => typeof v === 'string' && v.includes('********'));
  const 본문 = typeof 응.body === 'string' ? 응.body.replace(/\s+/g, ' ').trim() : '';
  const 꼬리 =
    응.status >= 400 && 본문 !== '' ? ` ${본문.slice(0, 본문상한)}${본문.length > 본문상한 ? '…' : ''}`
      : 응.status >= 200 && 응.status < 300 && (본문 === '[]' || 본문 === '{}') ? ` ${본문}` : '';
  return `${요.method} ${경로} · 인증 ${인증 ? '있음' : '없음'} → ${응.status}${꼬리}`;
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

/** 옛 꼴 케이스 한 회차의 단계들 — kit 이 절차마다 남긴 첨부(platform-step)에서 읽는다. trace 경계 첨부({ seq })와 못 읽는 첨부는 건너뛴다 */
export function 절차들(첨부들: readonly { name?: unknown; body?: unknown }[] | undefined): 단계글[] {
  return (첨부들 ?? []).flatMap((a) => {
    if (a.name !== STEP_ATTACHMENT || typeof a.body !== 'string') return [];
    try {
      const 절차 = JSON.parse(Buffer.from(a.body, 'base64').toString('utf8')) as 단계글;
      return Array.isArray(절차.assertions) ? [절차] : [];
    } catch {
      return [];
    }
  });
}

export const 절차확인들 = (첨부들: readonly { name?: unknown; body?: unknown }[] | undefined): 확인글[] => 절차들(첨부들).flatMap((s) => s.assertions ?? []);

/** 확인 문장 Fail 줄에서 두 값을 뗀 것 — 같은 문장으로 빨간지 견줄 때 쓴다(화면 값이 회차마다 달라도 같은 문장이다) */
export const 값꼬리떼기 = (오류: string | null): string | null => 오류?.replace(/ \(기대 .* · 화면 .*\)$/, '') ?? null;
