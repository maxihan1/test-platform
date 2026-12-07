import type { APIRequestContext } from '@playwright/test';

import { 계정번호, 본문읽기, 신고만들기, 인증머리, 줄목록 } from './api.helper.js';
import type { 받은응답, 만든것 } from './api.helper.js';

function 번호꺼내기(몸: Record<string, unknown>): string {
  return typeof 몸.id === 'string' ? 몸.id : '';
}

export function 번호비교(가: string, 나: string): number {
  if (가.length !== 나.length) return 가.length - 나.length;
  return 가 < 나 ? -1 : 가 > 나 ? 1 : 0;
}

export async function 공개타임라인번호들(request: APIRequestContext, 개수: number): Promise<string[]> {
  const 응답 = await request.get(`/api/v1/timelines/public?limit=${개수}`);
  return 줄목록(await 본문읽기(응답))
    .map((글) => 글.id)
    .filter((번호): 번호 is string => typeof 번호 === 'string');
}

export async function 공개글주소(request: APIRequestContext, acct: string): Promise<string> {
  const 계정 = await 계정번호(request, acct);
  if (계정 === '') return '';
  const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses?limit=40`);
  const 글 = 줄목록(await 본문읽기(응답)).find((항목) => 항목.visibility === 'public' && 항목.reblog === null && typeof 항목.url === 'string');
  return typeof 글?.url === 'string' ? 글.url : '';
}

export async function 태그번호(request: APIRequestContext, 이름: string): Promise<string> {
  const 응답 = await request.get(`/api/v1/tags/${encodeURIComponent(이름)}`);
  return 번호꺼내기(await 본문읽기(응답));
}

export async function 컬렉션항목넣기(request: APIRequestContext, 토큰: string | undefined, 컬렉션: string, 계정: string): Promise<만든것> {
  const 응답 = await request.post(`/api/v1/collections/${컬렉션}/items`, { headers: 인증머리(토큰), data: { account_id: 계정 } });
  const 몸 = await 본문읽기(응답);
  const 항목 = 몸.collection_item as Record<string, unknown> | undefined;
  return { status: 응답.status(), body: 몸, id: typeof 항목?.id === 'string' ? 항목.id : '' };
}

export async function 시험계정신고(request: APIRequestContext, 토큰: string | undefined, acct: string): Promise<만든것 & { 대상: string }> {
  const 계정 = await 계정번호(request, acct);
  if (계정 === '') return { status: 0, body: {}, id: '', 대상: '' };
  const 신고 = await 신고만들기(request, 토큰, { account_id: 계정, comment: 'qa-관리 API 시험 신고' });
  return { ...신고, 대상: 계정 };
}

export async function 관리계정조회(admin: APIRequestContext, 번호: string): Promise<받은응답> {
  const 응답 = await admin.get(`/api/v1/admin/accounts/${번호}`);
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 관리계정조치(admin: APIRequestContext, 번호: string, 종류: 'sensitive' | 'disable' | 'silence' | 'suspend'): Promise<number> {
  const 응답 = await admin.post(`/api/v1/admin/accounts/${번호}/action`, { data: { type: 종류, send_email_notification: false } });
  return 응답.status();
}

export async function 관리계정풀기(admin: APIRequestContext, 번호: string, 동작: 'enable' | 'unsensitive' | 'unsilence' | 'unsuspend'): Promise<받은응답> {
  if (번호 === '') return { status: 0, body: {} };
  const 경로 = {
    enable: `/api/v1/admin/accounts/${번호}/enable`,
    unsensitive: `/api/v1/admin/accounts/${번호}/unsensitive`,
    unsilence: `/api/v1/admin/accounts/${번호}/unsilence`,
    unsuspend: `/api/v1/admin/accounts/${번호}/unsuspend`,
  }[동작];
  const 응답 = await admin.post(경로);
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 도메인차단만들기(admin: APIRequestContext, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await admin.post('/api/v1/admin/domain_blocks', { data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: 번호꺼내기(몸) };
}

export async function 도메인차단지우기(admin: APIRequestContext, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await admin.delete(`/api/v1/admin/domain_blocks/${번호}`);
  return 응답.status();
}

export async function 허용도메인만들기(admin: APIRequestContext, 도메인: string): Promise<만든것> {
  const 응답 = await admin.post('/api/v1/admin/domain_allows', { data: { domain: 도메인 } });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: 번호꺼내기(몸) };
}

export async function 허용도메인지우기(admin: APIRequestContext, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await admin.delete(`/api/v1/admin/domain_allows/${번호}`);
  return 응답.status();
}

export async function 이메일도메인차단만들기(admin: APIRequestContext, 도메인: string): Promise<만든것> {
  const 응답 = await admin.post('/api/v1/admin/email_domain_blocks', { data: { domain: 도메인 } });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: 번호꺼내기(몸) };
}

export async function 이메일도메인차단지우기(admin: APIRequestContext, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await admin.delete(`/api/v1/admin/email_domain_blocks/${번호}`);
  return 응답.status();
}

export function 시험IP(): string {
  return `192.0.2.${1 + Math.floor(Math.random() * 254)}/32`;
}

export async function IP차단만들기(admin: APIRequestContext, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await admin.post('/api/v1/admin/ip_blocks', { data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: 번호꺼내기(몸) };
}

export async function IP차단지우기(admin: APIRequestContext, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await admin.delete(`/api/v1/admin/ip_blocks/${번호}`);
  return 응답.status();
}

export async function 이메일해시차단만들기(admin: APIRequestContext, 이메일: string): Promise<만든것> {
  const 응답 = await admin.post('/api/v1/admin/canonical_email_blocks', { data: { email: 이메일 } });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: 번호꺼내기(몸) };
}

export async function 이메일해시차단지우기(admin: APIRequestContext, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await admin.delete(`/api/v1/admin/canonical_email_blocks/${번호}`);
  return 응답.status();
}

export async function 인기링크후보번호(admin: APIRequestContext): Promise<string> {
  const 응답 = await admin.get('/api/v1/admin/trends/links');
  const 첫 = 줄목록(await 본문읽기(응답))[0];
  return typeof 첫?.id === 'string' || typeof 첫?.id === 'number' ? String(첫.id) : '';
}

export async function 검토대기인기글번호(admin: APIRequestContext): Promise<string> {
  const 응답 = await admin.get('/api/v1/admin/trends/statuses');
  const 목록 = 줄목록(await 본문읽기(응답));
  const 글 = 목록.find((항목) => 항목.requires_review === true) ?? 목록[0];
  return typeof 글?.id === 'string' ? 글.id : '';
}
