import type { APIRequestContext } from '@playwright/test';

import { 본문읽기, 인증머리, 줄목록, type 받은응답 } from './api.helper.js';

export interface 스트림 {
  status: number;
  contentType: string;
  body: string;
  기다리기: (찾을글: string, 밀리초: number) => Promise<boolean>;
  닫기: () => void;
}

const 작은그림 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function 글자만들기(길이: number, 글 = '가'): string {
  return 글.repeat(Math.max(0, 길이));
}

export function 주소만들기(앞: string, 길이: number): string {
  return 앞 + 글자만들기(길이 - 앞.length, 'a');
}

export async function 관계바꾸기(
  request: APIRequestContext,
  토큰: string | undefined,
  계정: string,
  동작: string,
  내용: Record<string, unknown> = {},
): Promise<받은응답> {
  const 응답 = await request.post(`/api/v1/accounts/${계정}/${동작}`, { headers: 인증머리(토큰), data: 내용 });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 팔로우요청처리(request: APIRequestContext, 토큰: string | undefined, 계정: string, 동작: 'authorize' | 'reject'): Promise<받은응답> {
  const 응답 = await request.post(`/api/v1/follow_requests/${계정}/${동작}`, { headers: 인증머리(토큰) });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 내정보바꾸기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<받은응답> {
  const 응답 = await request.patch('/api/v1/accounts/update_credentials', { headers: 인증머리(토큰), data: 내용 });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 프로필바꾸기(request: APIRequestContext, 토큰: string | undefined, 내용: Record<string, unknown>): Promise<받은응답> {
  const 응답 = await request.patch('/api/v1/profile', { headers: 인증머리(토큰), data: 내용 });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 프로필조회(request: APIRequestContext, 토큰: string | undefined): Promise<받은응답> {
  const 응답 = await request.get('/api/v1/profile', { headers: 인증머리(토큰) });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 프로필그림올리기(request: APIRequestContext, 토큰: string | undefined, 칸: 'avatar' | 'header'): Promise<받은응답> {
  const 응답 = await request.patch('/api/v1/accounts/update_credentials', {
    headers: 인증머리(토큰),
    multipart: { [칸]: { name: 'qa.png', mimeType: 'image/png', buffer: Buffer.from(작은그림, 'base64') } },
  });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export async function 프로필그림지우기(request: APIRequestContext, 토큰: string | undefined, 칸: 'avatar' | 'header'): Promise<받은응답> {
  const 응답 = await request.delete(`/api/v1/profile/${칸}`, { headers: 인증머리(토큰) });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}

export function 추가정보만들기(개수: number, 이름길이 = 4): Record<string, { name: string; value: string }> {
  const 칸들: Record<string, { name: string; value: string }> = {};
  for (let i = 0; i < 개수; i += 1) 칸들[String(i)] = { name: `${글자만들기(이름길이 - 1, 'q')}${i}`.slice(-이름길이), value: `qa-${i}` };
  return 칸들;
}

export function 추가정보되돌릴값(원래: unknown): Record<string, { name: string; value: string }> {
  const 목록 = Array.isArray(원래) ? (원래 as { name?: unknown; value?: unknown }[]) : [];
  const 칸들: Record<string, { name: string; value: string }> = {};
  목록.forEach((칸, i) => {
    칸들[String(i)] = { name: String(칸.name ?? ''), value: String(칸.value ?? '') };
  });
  if (목록.length === 0) 칸들['0'] = { name: '', value: '' };
  return 칸들;
}

export async function 도메인차단(request: APIRequestContext, 토큰: string | undefined, 도메인: string): Promise<number> {
  const 응답 = await request.post('/api/v1/domain_blocks', { headers: 인증머리(토큰), data: { domain: 도메인 } });
  return 응답.status();
}

export async function 도메인차단풀기(request: APIRequestContext, 토큰: string | undefined, 도메인: string): Promise<number> {
  const 응답 = await request.delete('/api/v1/domain_blocks', { headers: 인증머리(토큰), data: { domain: 도메인 } });
  return 응답.status();
}

export async function 차단도메인목록(request: APIRequestContext, 토큰: string | undefined): Promise<string[]> {
  const 응답 = await request.get('/api/v1/domain_blocks?limit=200', { headers: 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  return Array.isArray(몸.items) ? (몸.items as unknown[]).map(String) : [];
}

export async function 공지목록(request: APIRequestContext, 토큰: string | undefined): Promise<Record<string, unknown>[]> {
  const 응답 = await request.get('/api/v1/announcements', { headers: 인증머리(토큰) });
  const 몸 = await 본문읽기(응답);
  return 줄목록(몸);
}

export function 공지반응(공지: Record<string, unknown> | undefined, 이름: string): { name?: string; count?: number; me?: boolean } | undefined {
  const 반응들 = Array.isArray(공지?.reactions) ? (공지.reactions as { name?: string; count?: number; me?: boolean }[]) : [];
  return 반응들.find((반응) => 반응.name === 이름);
}

export async function 공지반응바꾸기(request: APIRequestContext, 토큰: string | undefined, 번호: string, 이름: string, 다나: boolean): Promise<number> {
  const 주소 = `/api/v1/announcements/${번호}/reactions/${encodeURIComponent(이름)}`;
  const 응답 = 다나 ? await request.put(주소, { headers: 인증머리(토큰) }) : await request.delete(주소, { headers: 인증머리(토큰) });
  return 응답.status();
}

export async function 앱토큰폐기(request: APIRequestContext, 내용: Record<string, string>): Promise<number> {
  const 응답 = await request.post('/oauth/revoke', { form: 내용 });
  return 응답.status();
}

export async function 스트림열기(경로: string, 토큰?: string): Promise<스트림> {
  const 끊기 = new AbortController();
  const 머리: Record<string, string> = 토큰 === undefined ? {} : 인증머리(토큰);
  const 응답 = await fetch(new URL(경로, process.env.PLATFORM_BASE_URL), { headers: 머리, signal: 끊기.signal, redirect: 'manual' });
  const contentType = 응답.headers.get('content-type') ?? '';
  let 쌓인글 = '';
  let body = '';
  const 읽개 = contentType.includes('text/event-stream') ? 응답.body?.getReader() : undefined;
  if (읽개 === undefined) body = await 응답.text();
  const 풀이 = new TextDecoder();
  const 기다리기 = async (찾을글: string, 밀리초: number): Promise<boolean> => {
    if (읽개 === undefined) return false;
    const 끝 = Date.now() + 밀리초;
    while (!쌓인글.includes(찾을글)) {
      const 남은 = 끝 - Date.now();
      if (남은 <= 0) return false;
      let 시계: ReturnType<typeof setTimeout> | undefined;
      const 마감 = new Promise<null>((r) => {
        시계 = setTimeout(() => r(null), 남은);
      });
      const 조각 = await Promise.race([읽개.read(), 마감]);
      clearTimeout(시계);
      if (조각 === null) return false;
      if (조각.done) return 쌓인글.includes(찾을글);
      쌓인글 += 풀이.decode(조각.value, { stream: true });
    }
    return true;
  };
  return {
    status: 응답.status,
    contentType,
    body,
    기다리기,
    닫기: () => 끊기.abort(),
  };
}

export async function 웹소켓열리나(경로: string, 토큰: string | undefined, 밀리초: number): Promise<boolean> {
  const 주소 = new URL(경로, process.env.PLATFORM_BASE_URL);
  주소.protocol = 주소.protocol === 'http:' ? 'ws:' : 'wss:';
  주소.searchParams.set('access_token', 토큰 ?? '');
  const 소켓 = new WebSocket(주소);
  let 결과 = undefined as boolean | undefined;
  소켓.addEventListener('open', () => {
    결과 ??= true;
  });
  소켓.addEventListener('error', () => {
    결과 ??= false;
  });
  소켓.addEventListener('close', () => {
    결과 ??= false;
  });
  const 끝 = Date.now() + 밀리초;
  while (결과 === undefined && Date.now() < 끝) {
    await new Promise((r) => setTimeout(r, 100));
  }
  소켓.close();
  return 결과 === true;
}
