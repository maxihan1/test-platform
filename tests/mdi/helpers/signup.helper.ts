import type { APIRequestContext } from '@playwright/test';

import { 관리계정조치 } from './admin.helper.js';
import { 고유이름, 본문읽기, 앱만들기, 앱토큰받기, 인증머리, 줄목록 } from './api.helper.js';
import type { 받은응답 } from './api.helper.js';

export interface 가입결과 extends 받은응답 {
  이름: string;
  토큰: string;
}

export function 가짜IP(): string {
  const 자리 = (끝: number): number => Math.floor(Math.random() * 끝);
  return `198.${18 + 자리(2)}.${자리(256)}.${1 + 자리(254)}`;
}

export function 가짜IP머리(ip: string, 토큰?: string): Record<string, string> {
  return { 'X-QA-Client-IP': ip, ...(토큰 === undefined ? {} : 인증머리(토큰)) };
}

export function 가입이름(길이 = 24): string {
  const 앞 = `tc_signup_${Date.now().toString(36)}`;
  let 뒤 = '';
  while (앞.length + 뒤.length < 길이) 뒤 += Math.floor(Math.random() * 36).toString(36);
  return 앞 + 뒤;
}

export function 새암호(길이 = 16): string {
  let 글 = 'Qa1';
  while (글.length < 길이) 글 += Math.floor(Math.random() * 36).toString(36);
  return 글;
}

export async function 가입앱토큰(request: APIRequestContext): Promise<string> {
  const 범위 = 'read write follow push';
  const 앱 = await 앱만들기(request, { client_name: 고유이름('signup'), redirect_uris: ['urn:ietf:wg:oauth:2.0:oob'], scopes: 범위 });
  const 토큰 = await 앱토큰받기(request, { client_id: 앱.body.client_id, client_secret: 앱.body.client_secret, scope: 범위 });
  return typeof 토큰.body.access_token === 'string' ? 토큰.body.access_token : '';
}

export async function 가입하기(request: APIRequestContext, 앱토큰: string | undefined, ip: string, 바꿀값: Record<string, unknown> = {}): Promise<가입결과> {
  const 이름 = typeof 바꿀값.username === 'string' ? 바꿀값.username : 가입이름();
  const 응답 = await request.post('/api/v1/accounts', {
    headers: 가짜IP머리(ip, 앱토큰),
    data: { username: 이름, email: `${가입이름()}@maxihan.com`, password: 새암호(), agreement: true, locale: 'ko', ...바꿀값 },
  });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, 이름, 토큰: typeof 몸.access_token === 'string' ? 몸.access_token : '' };
}

export async function 신규계정가입(request: APIRequestContext, ip = 가짜IP()): Promise<가입결과> {
  return 가입하기(request, await 가입앱토큰(request), ip);
}

export function 가입오류코드들(몸: Record<string, unknown>, 칸: string): string[] {
  const 칸들 = 몸.details as Record<string, { error?: unknown }[]> | undefined;
  return (칸들?.[칸] ?? []).map((줄) => String(줄.error));
}

export async function 관리계정찾기(admin: APIRequestContext, 이름: string): Promise<Record<string, unknown> | undefined> {
  const 응답 = await admin.get(`/api/v2/admin/accounts?username=${encodeURIComponent(이름)}`);
  return 줄목록(await 본문읽기(응답)).find((계정) => 계정.username === 이름 && 계정.domain === null);
}

export async function 가입계정지우기(admin: APIRequestContext, 이름: string): Promise<number> {
  if (!이름.startsWith('tc_signup')) return 0;
  const 계정 = await 관리계정찾기(admin, 이름);
  if (typeof 계정?.id !== 'string') return 0;
  if (계정.approved === false) return (await admin.post(`/api/v1/admin/accounts/${계정.id}/reject`)).status();
  if (계정.suspended !== true) await 관리계정조치(admin, 계정.id, 'suspend');
  return (await admin.delete(`/api/v1/admin/accounts/${계정.id}`)).status();
}

export function 긴이메일(길이: number): string {
  const 뒤 = '@maxihan.com';
  return 가입이름(길이 - 뒤.length) + 뒤;
}
