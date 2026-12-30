import type { APIRequestContext } from '@playwright/test';

import { 고유이름, 본문읽기, 앱만들기 } from './api.helper.js';
import type { 받은응답 } from './api.helper.js';

export interface 시험앱 {
  client_id: string;
  client_secret: string;
  redirect_uri: string;
  scope: string;
}

export interface 인가화면 {
  status: number;
  글: string;
  양식: Record<string, string> | null;
}

const 돌아올주소 = 'https://qa.example/callback';

function 양식읽기(글: string, 주소: string): Record<string, string> | null {
  const 양식 = (글.match(/<form[\s\S]*?<\/form>/g) ?? []).find((조각) => 조각.includes(`action="${주소}"`));
  if (양식 === undefined) return null;
  const 칸들: Record<string, string> = {};
  for (const [칸] of 양식.matchAll(/<input[^>]*>/g)) {
    const 이름 = /name="([^"]*)"/.exec(칸)?.[1];
    if (이름 !== undefined) 칸들[이름] = (/value="([^"]*)"/.exec(칸)?.[1] ?? '').replaceAll('&amp;', '&');
  }
  return 칸들;
}

export async function 웹로그인(request: APIRequestContext, 아이디: string | undefined, 암호: string | undefined): Promise<boolean> {
  const 양식 = 양식읽기(await (await request.get('/auth/sign_in')).text(), '/auth/sign_in');
  const 응답 = await request.post('/auth/sign_in', {
    form: { authenticity_token: 양식?.authenticity_token ?? '', 'user[email]': 아이디 ?? '', 'user[password]': 암호 ?? '' },
    maxRedirects: 0,
  });
  return 응답.status() === 302 && !(응답.headers().location ?? '').includes('/auth/');
}

export async function 시험앱등록(request: APIRequestContext, scope = 'read write push'): Promise<시험앱> {
  const 앱 = await 앱만들기(request, { client_name: 고유이름('oauth'), redirect_uris: [돌아올주소], scopes: scope });
  return { client_id: String(앱.body.client_id ?? ''), client_secret: String(앱.body.client_secret ?? ''), redirect_uri: 돌아올주소, scope };
}

export async function 인가화면열기(request: APIRequestContext, 앱: Pick<시험앱, 'client_id' | 'redirect_uri' | 'scope'>, 더할값: Record<string, string> = {}): Promise<인가화면> {
  const 값 = new URLSearchParams({ client_id: 앱.client_id, redirect_uri: 앱.redirect_uri, scope: 앱.scope, response_type: 'code', ...더할값 });
  const 응답 = await request.get(`/oauth/authorize?${값.toString()}`, { maxRedirects: 0 });
  const 글 = await 응답.text();
  return { status: 응답.status(), 글, 양식: 양식읽기(글, '/oauth/authorize') };
}

export async function 인가승인(request: APIRequestContext, 양식: Record<string, string>): Promise<{ status: number; 주소: string; code: string }> {
  const 응답 = await request.post('/oauth/authorize', { form: 양식, maxRedirects: 0 });
  const 주소 = 응답.headers().location ?? '';
  return { status: 응답.status(), 주소, code: URL.canParse(주소) ? (new URL(주소).searchParams.get('code') ?? '') : '' };
}

export async function 코드로토큰받기(request: APIRequestContext, 앱: 시험앱, code: string): Promise<받은응답> {
  const 응답 = await request.post('/oauth/token', {
    form: { grant_type: 'authorization_code', code, client_id: 앱.client_id, client_secret: 앱.client_secret, redirect_uri: 앱.redirect_uri },
  });
  return { status: 응답.status(), body: await 본문읽기(응답) };
}
