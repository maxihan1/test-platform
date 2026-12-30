import type { APIRequestContext } from '@playwright/test';

import { 웹부르기, 웹세션열기 } from './login-inject.helper.js';
import type { 계정 } from './mastodon-api.helper.js';

export type 계정조치종류 = 'disable' | 'sensitive' | 'silence' | 'suspend';
export type 관리계정상태값 = { disabled: boolean; silenced: boolean; suspended: boolean; sensitized: boolean };

const 풀기경로: Record<계정조치종류, string> = { disable: 'enable', sensitive: 'unsensitive', silence: 'unsilence', suspend: 'unsuspend' };
const 상태칸: Record<계정조치종류, keyof 관리계정상태값> = { disable: 'disabled', sensitive: 'sensitized', silence: 'silenced', suspend: 'suspended' };

async function 받기<T>(admin: APIRequestContext, 어떻게: 'GET' | 'POST' | 'DELETE', 경로: string, 본문?: Record<string, unknown>): Promise<T> {
  const res = await admin.fetch(경로, { method: 어떻게, ...(본문 !== undefined && { data: 본문 }) });
  const 글 = await res.text();
  if (!res.ok()) throw new Error(`${어떻게} ${경로} 실패 — HTTP ${String(res.status())} ${글.slice(0, 200)}`);
  return (글 === '' ? null : JSON.parse(글)) as T;
}

export async function 관리계정번호(admin: APIRequestContext, 사용자명: string): Promise<string> {
  return (await 받기<{ id: string }>(admin, 'GET', `/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`)).id;
}

export async function 관리계정상태(admin: APIRequestContext, 사용자명: string): Promise<관리계정상태값> {
  const 번호 = await 관리계정번호(admin, 사용자명);
  const 값 = await 받기<Partial<관리계정상태값>>(admin, 'GET', `/api/v1/admin/accounts/${번호}`);
  return { disabled: 값.disabled === true, silenced: 값.silenced === true, suspended: 값.suspended === true, sensitized: 값.sensitized === true };
}

export async function 계정조치하기(admin: APIRequestContext, 사용자명: string, 종류: 계정조치종류): Promise<관리계정상태값> {
  const 번호 = await 관리계정번호(admin, 사용자명);
  await 받기(admin, 'POST', `/api/v1/admin/accounts/${번호}/action`, { type: 종류 });
  return 관리계정상태(admin, 사용자명);
}

export async function 중재경고보내기(admin: APIRequestContext, 사용자명: string, 문구: string, 알림보내기 = true): Promise<void> {
  const 번호 = await 관리계정번호(admin, 사용자명);
  await 받기(admin, 'POST', `/api/v1/admin/accounts/${번호}/action`, { type: 'none', text: 문구, send_email_notification: 알림보내기 });
}

export async function 신고된글삭제조치(관리자: 계정, 신고번호: string): Promise<void> {
  const 끝 = AbortSignal.timeout(20_000);
  const 통 = await 웹세션열기(관리자.아이디, 관리자.암호, 끝);
  const 화면 = await 웹부르기(통, `/admin/reports/${신고번호}`, 끝);
  const csrf = /name="csrf-token" content="([^"]+)"/.exec(await 화면.text())?.[1];
  if (화면.status !== 200 || csrf === undefined) throw new Error(`웹 관리 화면에서 신고 ${신고번호} 을(를) 못 열었다 — HTTP ${String(화면.status)}`);
  const 조치 = await 웹부르기(통, `/admin/reports/${신고번호}/actions`, 끝, { authenticity_token: csrf, moderation_action: 'delete', text: '' });
  if (조치.status !== 302 || !(조치.headers.get('location') ?? '').endsWith('/admin/reports')) throw new Error(`신고 ${신고번호} 글 삭제 조치가 안 됐다 — HTTP ${String(조치.status)}`);
}

export async function 계정조치풀기(admin: APIRequestContext, 사용자명: string): Promise<관리계정상태값> {
  const 번호 = await 관리계정번호(admin, 사용자명);
  const 지금 = await 관리계정상태(admin, 사용자명);
  for (const 종류 of ['suspend', 'silence', 'disable', 'sensitive'] as const) {
    if (지금[상태칸[종류]]) await 받기(admin, 'POST', `/api/v1/admin/accounts/${번호}/${풀기경로[종류]}`);
  }
  return 관리계정상태(admin, 사용자명);
}

export async function 이메일도메인막기(admin: APIRequestContext, 도메인: string): Promise<string> {
  return (await 받기<{ id: string }>(admin, 'POST', '/api/v1/admin/email_domain_blocks', { domain: 도메인 })).id;
}

export async function 이메일도메인풀기(admin: APIRequestContext, 번호: string): Promise<void> {
  const res = await admin.fetch(`/api/v1/admin/email_domain_blocks/${번호}`, { method: 'DELETE' });
  if (!res.ok() && res.status() !== 404) throw new Error(`DELETE 이메일 도메인 차단 ${번호} 실패 — HTTP ${String(res.status())} ${(await res.text()).slice(0, 200)}`);
}

export async function 유행글후보(admin: APIRequestContext): Promise<{ id: string; requires_review?: boolean }[]> {
  return 받기(admin, 'GET', '/api/v1/admin/trends/statuses');
}
