import type { BrowserContext, Page } from '@playwright/test';

import { 다른계정창, 화면으로로그인 } from './login.helper.js';

export interface 새계정 {
  사용자명: string;
  이메일: string;
  암호: string;
}

async function 빈묶음(page: Page): Promise<BrowserContext> {
  const 브라우저 = page.context().browser();
  if (!브라우저) throw new Error('브라우저를 못 찾아 빈 창 묶음을 만들 수 없다');
  return 브라우저.newContext({ extraHTTPHeaders: { 'Accept-Language': 'ko' } });
}

export function 가입이름(머리 = 'tc_signup'): string {
  return `${머리}_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`.slice(0, 30);
}

export async function 가입요청(page: Page, 사용자명 = 가입이름()): Promise<새계정> {
  const 계정: 새계정 = { 사용자명, 이메일: `${사용자명}@maxihan.com`, 암호: `Tc!${Math.random().toString(36).slice(2, 12)}Aa9` };
  const 묶음 = await 빈묶음(page);
  try {
    const 양식 = await (await 묶음.request.get('/auth/sign_up')).text();
    const 표 = /name="authenticity_token" value="([^"]+)"/.exec(양식)?.[1];
    if (!표) throw new Error('가입 양식에서 요청 표를 못 찾았다');
    let 시도 = 0;
    let 끝: string | undefined;
    do {
      if (시도 > 0) await new Promise((r) => setTimeout(r, 1500));
      시도 += 1;
      const 응답 = await 묶음.request.post('/auth', {
        form: {
          authenticity_token: 표,
          'user[account_attributes][username]': 계정.사용자명,
          'user[email]': 계정.이메일,
          'user[password]': 계정.암호,
          'user[password_confirmation]': 계정.암호,
          'user[confirm_password]': '',
          'user[website]': '',
          accept: '',
          'user[invite_code]': '',
          'user[agreement]': '1',
        },
        maxRedirects: 0,
      });
      끝 = 응답.status() === 302 ? 응답.headers()['location'] : undefined;
    } while (끝 === undefined && 시도 < 5);
    if (끝 === undefined) throw new Error(`${계정.사용자명} 가입 요청이 다섯 번 다 받아들여지지 않았다`);
    return 계정;
  } finally {
    await 묶음.close();
  }
}

export async function 이메일확인처리(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined, 사용자명: string): Promise<void> {
  const 브라우저 = page.context().browser();
  if (!브라우저) throw new Error('브라우저를 못 찾아 관리자 창을 열 수 없다');
  const 관리 = await 다른계정창(브라우저, 관리자아이디, 관리자암호);
  try {
    const 목록 = await (await 관리.request.get(`/admin/accounts?username=${encodeURIComponent(사용자명)}&origin=local`)).text();
    const 번호 = new RegExp(`href="/admin/accounts/(\\d+)"[^>]*>[\\s\\S]{0,600}?${사용자명}`).exec(목록)?.[1];
    if (!번호) throw new Error(`관리자 계정 목록에서 ${사용자명} 을 못 찾았다`);
    const 상세 = await (await 관리.request.get(`/admin/accounts/${번호}`)).text();
    const 표 = /<meta name="csrf-token" content="([^"]+)"/.exec(상세)?.[1];
    if (!표) throw new Error('관리자 계정 화면에서 요청 표를 못 찾았다');
    const 응답 = await 관리.request.post(`/admin/accounts/${번호}/confirmation`, { form: { _method: 'post', authenticity_token: 표 }, maxRedirects: 0 });
    if (응답.status() >= 400) throw new Error(`${사용자명} 이메일 확인 처리가 ${String(응답.status())} 로 끝났다`);
  } finally {
    await 관리.context().close();
  }
}

export async function 신규계정로그인(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined): Promise<새계정> {
  const 계정 = await 가입요청(page);
  await 이메일확인처리(page, 관리자아이디, 관리자암호, 계정.사용자명);
  await 화면으로로그인(page, 계정.이메일, 계정.암호);
  return 계정;
}
