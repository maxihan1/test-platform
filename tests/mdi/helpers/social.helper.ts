import type { APIRequestContext } from '@playwright/test';

import { 계정번호, 고유이름, 글쓰기, 내계정, 본문읽기, 인증머리, 줄목록, type 만든것, type 받은응답 } from './api.helper.js';

export interface 알림재료 {
  글번호: string;
  알림번호: string;
  묶음키: string;
}

export interface 요청재료 {
  글번호: string;
  요청번호: string;
}

const 시험키 = {
  p256dh: 'BHdJOFikyxv2hfaSBEZo7QCRl6rcQxNo7k4Bp0xBS8rdxwzlPdSU6PCRjlsjoOIt-z6giNYKgvEyZ4tbb9py0fo',
  auth: '4TBzReuFeJXgT022n7tPTg',
};

const 넣을계정이름 = [
  ...Array.from({ length: 20 }, (_, i) => `qa_feat_${String(i + 1).padStart(2, '0')}`),
  'hana_photo', 'minjun_dev', 'seoyeon_books', 'jiho_cafe', 'news_bot', 'noisy_cho', 'dn_len20', 'dn_len21', 'qa_fresh',
];

export async function 즐겨찾기알림만들기(request: APIRequestContext, 받는토큰: string | undefined, 누르는토큰: string | undefined): Promise<알림재료> {
  const 글 = await 글쓰기(request, 받는토큰, { status: `${고유이름('noti')} 즐겨찾기 알림 준비`, visibility: 'unlisted' });
  const 빈것: 알림재료 = { 글번호: 글.id, 알림번호: '', 묶음키: '' };
  if (글.id === '') return 빈것;
  await request.post(`/api/v1/statuses/${글.id}/favourite`, { headers: 인증머리(누르는토큰) });
  const 끝 = Date.now() + 10_000;
  do {
    const 응답 = await request.get('/api/v1/notifications?types[]=favourite&limit=40', { headers: 인증머리(받는토큰) });
    const 찾은 = 줄목록(await 본문읽기(응답)).find((n) => (n.status as Record<string, unknown> | null)?.id === 글.id);
    if (typeof 찾은?.id === 'string') {
      return { 글번호: 글.id, 알림번호: 찾은.id, 묶음키: typeof 찾은.group_key === 'string' ? 찾은.group_key : '' };
    }
    await new Promise((r) => setTimeout(r, 500));
  } while (Date.now() < 끝);
  return 빈것;
}

export async function 알림정책조회(request: APIRequestContext, 토큰: string | undefined): Promise<받은응답> {
  const 응답 = await request.get('/api/v2/notifications/policy', { headers: 인증머리(토큰) });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 알림정책바꾸기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<받은응답> {
  const 응답 = await request.patch('/api/v2/notifications/policy', { headers: 인증머리(토큰), data: 내용 });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 알림요청만들기(request: APIRequestContext, 받는토큰: string | undefined, 보내는토큰: string | undefined): Promise<요청재료> {
  const 받는이 = await 내계정(request, 받는토큰);
  const 보내는이 = await 내계정(request, 보내는토큰);
  const 받는이름 = typeof 받는이.body.acct === 'string' ? 받는이.body.acct : '';
  const 글 = await 글쓰기(request, 보내는토큰, { status: `@${받는이름} ${고유이름('req')} 알림 요청 준비`, visibility: 'direct' });
  const 빈것: 요청재료 = { 글번호: 글.id, 요청번호: '' };
  if (글.id === '' || 보내는이.id === '') return 빈것;
  const 끝 = Date.now() + 10_000;
  do {
    const 응답 = await request.get('/api/v1/notifications/requests?limit=80', { headers: 인증머리(받는토큰) });
    const 찾은 = 줄목록(await 본문읽기(응답)).find((r) => (r.account as Record<string, unknown> | undefined)?.id === 보내는이.id);
    if (typeof 찾은?.id === 'string') return { 글번호: 글.id, 요청번호: 찾은.id };
    await new Promise((r) => setTimeout(r, 500));
  } while (Date.now() < 끝);
  return 빈것;
}

export async function 알림요청버리기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.post(`/api/v1/notifications/requests/${번호}/dismiss`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 푸시구독만들기(request: APIRequestContext, 토큰: string | undefined, 주소: string, 알림종류: Record<string, boolean>): Promise<받은응답> {
  const 응답 = await request.post('/api/v1/push/subscription', {
    headers: 인증머리(토큰),
    data: { subscription: { endpoint: 주소, keys: 시험키 }, data: { alerts: 알림종류 } },
  });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 푸시구독지우기(request: APIRequestContext, 토큰: string | undefined): Promise<number> {
  const 응답 = await request.delete('/api/v1/push/subscription', { headers: 인증머리(토큰) });
  return 응답.status();
}

export function 푸시주소(): string {
  return `https://push.example.com/${고유이름('push')}`;
}

export function 태그이름(): string {
  return `qa${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export async function 태그팔로우취소(request: APIRequestContext, 토큰: string | undefined, 이름: string): Promise<number> {
  const 응답 = await request.post(`/api/v1/tags/${encodeURIComponent(이름)}/unfollow`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 태그추천취소(request: APIRequestContext, 토큰: string | undefined, 이름: string): Promise<number> {
  const 응답 = await request.post(`/api/v1/tags/${encodeURIComponent(이름)}/unfeature`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 추천해시태그더하기(request: APIRequestContext, 토큰: string | undefined, 이름: string): Promise<만든것> {
  const 응답 = await request.post('/api/v1/featured_tags', { headers: 인증머리(토큰), data: { name: 이름 } });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 추천해시태그지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v1/featured_tags/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 추천해시태그목록(request: APIRequestContext, 토큰: string | undefined): Promise<Record<string, unknown>[]> {
  const 응답 = await request.get('/api/v1/featured_tags', { headers: 인증머리(토큰) });
  return 줄목록(await 본문읽기(응답));
}

export async function 팔로우한계정번호(request: APIRequestContext, 토큰: string | undefined): Promise<string> {
  const 나 = await 내계정(request, 토큰);
  if (나.id === '') return '';
  const 응답 = await request.get(`/api/v1/accounts/${나.id}/following?limit=40`, { headers: 인증머리(토큰) });
  const 첫 = 줄목록(await 본문읽기(응답))[0];
  return typeof 첫?.id === 'string' ? 첫.id : '';
}

export function 길이맞춘이름(앞: string, 길이: number): string {
  const 머리 = 고유이름(앞);
  return 머리.length >= 길이 ? 머리.slice(0, 길이) : 머리 + 'a'.repeat(길이 - 머리.length);
}

export async function 내컬렉션이름들(request: APIRequestContext, 토큰: string | undefined): Promise<string[]> {
  const 나 = await 내계정(request, 토큰);
  if (나.id === '') return [];
  const 응답 = await request.get(`/api/v1/accounts/${나.id}/collections`, { headers: 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  const 묶음 = Array.isArray(몸.collections) ? (몸.collections as Record<string, unknown>[]) : [];
  return 묶음.map((c) => String(c.name));
}

export async function 컬렉션넣을계정번호들(request: APIRequestContext, 토큰: string | undefined, 개수: number): Promise<string[]> {
  const 번호들: string[] = [];
  for (const 이름 of 넣을계정이름) {
    if (번호들.length >= 개수) break;
    const 응답 = await request.get(`/api/v1/accounts/lookup?acct=${encodeURIComponent(이름)}`, { headers: 인증머리(토큰) });
    const 몸 = await 본문읽기(응답);
    const 승인 = (몸.feature_approval as Record<string, unknown> | undefined)?.current_user;
    if (typeof 몸.id === 'string' && 승인 !== 'denied') 번호들.push(몸.id);
  }
  return 번호들;
}

export async function 시드컬렉션번호(request: APIRequestContext, acct: string, 이름: string, 토큰?: string): Promise<string> {
  const 주인 = await 계정번호(request, acct);
  if (주인 === '') return '';
  const 응답 = await request.get(`/api/v1/accounts/${주인}/collections`, { headers: 토큰 === undefined ? {} : 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  const 묶음 = Array.isArray(몸.collections) ? (몸.collections as Record<string, unknown>[]) : [];
  const 찾은 = 묶음.find((c) => c.name === 이름);
  return typeof 찾은?.id === 'string' ? 찾은.id : '';
}

export async function 구버전필터만들기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await request.post('/api/v1/filters', { headers: 인증머리(토큰), data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 구버전필터지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string, 글들: string[]): Promise<number> {
  const 응답 = 번호 === '' ? undefined : await request.delete(`/api/v1/filters/${번호}`, { headers: 인증머리(토큰) });
  const 목록 = await request.get('/api/v2/filters', { headers: 인증머리(토큰) });
  const 남은 = 줄목록(await 본문읽기(목록)).filter((f) => 글들.includes(String(f.title)) && typeof f.id === 'string');
  for (const 필터 of 남은) await request.delete(`/api/v2/filters/${String(필터.id)}`, { headers: 인증머리(토큰) });
  return 응답?.status() ?? 0;
}

export async function 응답읽기(응답: { status(): number; text(): Promise<string> }): Promise<받은응답> {
  return { status: 응답.status(), body: await 본문읽기(응답) };
}
