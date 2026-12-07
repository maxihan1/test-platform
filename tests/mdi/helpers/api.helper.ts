import type { APIRequestContext } from '@playwright/test';

export interface 받은응답 {
  status: number;
  body: Record<string, unknown>;
}

export interface 만든것 extends 받은응답 {
  id: string;
}

const 작은그림 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function 인증머리(토큰: string | undefined): Record<string, string> {
  return { Authorization: `Bearer ${토큰 ?? ''}` };
}

export function 고유이름(앞: string): string {
  return `qa-${앞}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export async function 본문읽기(응답: { text(): Promise<string> }): Promise<Record<string, unknown>> {
  const 글 = await 응답.text();
  try {
    const 값: unknown = JSON.parse(글);
    if (Array.isArray(값)) return { items: 값 };
    return typeof 값 === 'object' && 값 !== null ? (값 as Record<string, unknown>) : { value: 값 };
  } catch {
    return { text: 글 };
  }
}

export async function 계정번호(request: APIRequestContext, acct: string): Promise<string> {
  const 응답 = await request.get(`/api/v1/accounts/lookup?acct=${encodeURIComponent(acct)}`);
  const 몸 = await 본문읽기(응답);
  return typeof 몸.id === 'string' ? 몸.id : '';
}

export async function 내계정(request: APIRequestContext, 토큰: string | undefined): Promise<만든것> {
  const 응답 = await request.get('/api/v1/accounts/verify_credentials', { headers: 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 글쓰기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await request.post('/api/v1/statuses', { headers: 인증머리(토큰), data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 글지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v1/statuses/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 리스트만들기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await request.post('/api/v1/lists', { headers: 인증머리(토큰), data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 리스트지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v1/lists/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 필터만들기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await request.post('/api/v2/filters', { headers: 인증머리(토큰), data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 필터지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v2/filters/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 컬렉션만들기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await request.post('/api/v1/collections', { headers: 인증머리(토큰), data: 내용 });
  const 몸 = await 본문읽기(응답);
  const 감싼 = 몸.collection as Record<string, unknown> | undefined;
  return { status: 응답.status(), body: 몸, id: typeof 감싼?.id === 'string' ? 감싼.id : '' };
}

export async function 컬렉션지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v1/collections/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 앱만들기(request: APIRequestContext, 내용: Record<string, unknown>): Promise<받은응답> {
  const 응답 = await request.post('/api/v1/apps', { data: 내용 });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 앱토큰받기(request: APIRequestContext, 내용: Record<string, unknown>): Promise<받은응답> {
  const 응답 = await request.post('/oauth/token', { form: { grant_type: 'client_credentials', ...내용 } as Record<string, string> });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 그림올리기(request: APIRequestContext, 토큰: string | undefined, 설명 = ''): Promise<만든것> {
  const 응답 = await request.post('/api/v2/media', {
    headers: 인증머리(토큰),
    multipart: { file: { name: 'qa.png', mimeType: 'image/png', buffer: Buffer.from(작은그림, 'base64') }, description: 설명 },
  });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 미디어처리될때까지(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  const 끝 = Date.now() + 10_000;
  let 상태 = 0;
  do {
    const 응답 = await request.get(`/api/v1/media/${번호}`, { headers: 인증머리(토큰) });
    상태 = 응답.status();
    if (상태 !== 206) return 상태;
    await new Promise((r) => setTimeout(r, 500));
  } while (Date.now() < 끝);
  return 상태;
}

export async function 미디어지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v1/media/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 예약글지우기(request: APIRequestContext, 토큰: string | undefined, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await request.delete(`/api/v1/scheduled_statuses/${번호}`, { headers: 인증머리(토큰) });
  return 응답.status();
}

export function 분뒤(분: number): string {
  return new Date(Date.now() + 분 * 60_000).toISOString();
}

export async function 공개글번호(request: APIRequestContext): Promise<string> {
  const 응답 = await request.get('/api/v1/timelines/public?local=true&limit=1');
  const 몸 = await 본문읽기(응답);
  const 목록 = Array.isArray(몸.items) ? (몸.items as Record<string, unknown>[]) : [];
  return typeof 목록[0]?.id === 'string' ? 목록[0].id : '';
}

export async function 공개설문번호(request: APIRequestContext, acct = 'minjun_dev'): Promise<string> {
  const 계정 = await 계정번호(request, acct);
  if (계정 === '') return '';
  const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses?limit=40`);
  const 몸 = await 본문읽기(응답);
  const 목록 = Array.isArray(몸.items) ? (몸.items as Record<string, unknown>[]) : [];
  const 설문 = 목록.map((글) => 글.poll as Record<string, unknown> | null).find((p) => p !== null && typeof p?.id === 'string');
  return typeof 설문?.id === 'string' ? 설문.id : '';
}

export async function 관계조회(request: APIRequestContext, 토큰: string | undefined, 계정: string): Promise<받은응답> {
  const 응답 = await request.get(`/api/v1/accounts/relationships?id[]=${계정}`, { headers: 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  const 첫 = Array.isArray(몸.items) ? (몸.items[0] as Record<string, unknown> | undefined) : undefined;
  return { status: 응답.status(), body: 첫 ?? {} };
}

export async function 신고만들기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<만든것> {
  const 응답 = await request.post('/api/v1/reports', { headers: 인증머리(토큰), data: 내용 });
  const 몸 = await 본문읽기(응답);
  return { status: 응답.status(), body: 몸, id: typeof 몸.id === 'string' ? 몸.id : '' };
}

export async function 신고해결(admin: APIRequestContext, 번호: string): Promise<number> {
  if (번호 === '') return 0;
  const 응답 = await admin.post(`/api/v1/admin/reports/${번호}/resolve`);
  return 응답.status();
}

export function 줄목록(몸: Record<string, unknown>): Record<string, unknown>[] {
  return Array.isArray(몸.items) ? (몸.items as Record<string, unknown>[]) : [];
}
