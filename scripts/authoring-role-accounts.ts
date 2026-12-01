// 작성에 쓸 디바이스를 자식에게 넘기고, AI 가 만든 계정을 끝내기 전에 대상 서버 줄의 "일반 회원 N" 으로 등록한다 (도메인/작성 §3.6 "★ 멀티 디바이스" · §7 role-accounts)

import type { 계정줄, 어드민키줄 } from './authoring-accounts.js';
import { 인증헤더 } from './authoring-io.js';
import { 고른폰들 } from './authoring-phone-farm.js';
import { type 만든계정, 만든계정읽기 } from './authoring-phone-plan.js';

/** 요청 params.devices(서버가 모양을 본 디바이스 번호 목록)를 돌려 보기 명령이 읽는 쉼표 글로. 없으면 빈 글 */
export function 작성디바이스글(params: unknown): string {
  const 값 = (params as { devices?: unknown } | null | undefined)?.devices;
  return 고른폰들(Array.isArray(값) ? 값.filter((x): x is string => typeof x === 'string').join(',') : undefined).join(',');
}

/**
 * 돌려 보기 명령이 나눠 돈 앱 줄 — authoring-run3-env `앱줄주소` 와 같은 차례다. 앱은 계정 맨 앞 줄이 먼저고, 게임은 PLATFORM_BASE_URL 이 먼저라
 * 대조 · 화면만 작성의 대상 서버 줄(에이전트가 어드민 키 줄 주소를 덮는다) → 어드민 키 줄 → 계정 맨 앞 줄 차례다
 */
export function 등록할줄(것: { target?: { env: string }; accounts?: readonly Pick<계정줄, 'env'>[]; adminKey?: Pick<어드민키줄, 'env'> }, 게임: boolean): string | undefined {
  return 게임 ? (것.target?.env ?? 것.adminKey?.env ?? 것.accounts?.[0]?.env) : (것.accounts?.[0]?.env ?? 것.target?.env);
}

/** 만든 계정 비밀번호도 올리는 글에서 가린다 — 올리기는 `비밀번호들(것)` 하나로 목록을 만든다 */
export function 만든계정가리기<T extends { accounts?: 계정줄[] }>(것: T, 만든: readonly 만든계정[]): T {
  if (만든.length === 0) return 것;
  return { ...것, accounts: [...(것.accounts ?? []), ...만든.map((a) => ({ env: '', baseUrl: null, role: '', loginId: a.loginId, loginPassword: a.password }))] };
}

const 까닭말 = { SAME_ID: '이미 있는 아이디', LIMIT: '역할 20개 상한' } as const;

/**
 * 자료 폴더 out/accounts-made.json 의 계정을 등록하고 결과 요약 줄을 돌려준다. 만든 계정이 없으면 빈 목록. 던지지 않는다 — 못 올려도 PR 은 간다.
 * 줄에 비밀번호를 싣지 않는다. 같은 아이디는 서버가 건너뛰어 이어하기가 다시 불러도 두 번 등록되지 않는다
 */
export async function 만든계정등록(서버: { 주소기지: string; 토큰: string }, 번호: number, 줄: string | undefined, 자료: string, 부르기: typeof fetch = fetch): Promise<string[]> {
  const 만든 = 만든계정읽기(자료);
  if (만든.length === 0) return [];
  if (줄 === undefined) return [`⚠️ AI 가 만든 계정 ${만든.length}개를 역할 계정으로 등록하지 못했다 — 나눠 돈 대상 서버 줄을 모른다`];
  try {
    const 답 = await 부르기(`${서버.주소기지}/api/authoring/requests/${String(번호)}/role-accounts`, {
      method: 'POST',
      headers: { ...인증헤더(서버.토큰), 'content-type': 'application/json' },
      body: JSON.stringify({ env: 줄, accounts: 만든.map((a) => ({ loginId: a.loginId, password: a.password })) }),
      signal: AbortSignal.timeout(30_000),
    });
    const 몸 = (await 답.json().catch(() => null)) as { error?: unknown; added?: { role?: unknown; loginId?: unknown }[]; skipped?: { loginId?: unknown; reason?: unknown }[] } | null;
    if (!답.ok) return [`⚠️ AI 가 만든 계정 ${만든.length}개를 역할 계정으로 등록하지 못했다 — 서버 ${답.status}${typeof 몸?.error === 'string' ? ` ${몸.error}` : ''}`];
    const 더한 = (몸?.added ?? []).map((a) => `${String(a.role)}(${String(a.loginId)})`);
    const 뺀 = (몸?.skipped ?? []).map((a) => `${String(a.loginId)}(${까닭말[a.reason as keyof typeof 까닭말] ?? String(a.reason)})`);
    return [
      ...(더한.length === 0 ? [] : [`AI 가 만든 계정을 "${줄}" 줄의 역할 계정으로 등록했다 — ${더한.join(' · ')}`]),
      ...(뺀.length === 0 ? [] : [`등록하지 않은 AI 계정 ${뺀.length}개 — ${뺀.join(' · ')}`]),
    ];
  } catch (err) {
    return [`⚠️ AI 가 만든 계정 ${만든.length}개를 역할 계정으로 등록하지 못했다 — ${err instanceof Error ? err.name : '알 수 없는 오류'}`];
  }
}
