import { request, type Page } from '@playwright/test';

import { 계정번호찾기, 계정승인여부, 계정조치풀기, 계정지우기 } from './admin-api.helper.js';

export interface 만든계정 {
  번호: string;
  아이디: string;
  이메일: string;
  암호: string;
}

type 가입방식 = '누구나 가입 할 수 있음' | '가입하려면 승인이 필요함' | '아무도 가입 할 수 없음';

export function 고유이름(머리말: string): string {
  return `${머리말}${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`.slice(0, 28);
}

export async function 가입방식바꾸기(page: Page, 방식: 가입방식): Promise<void> {
  await page.goto('/admin/settings/registrations');
  await page.getByLabel('누가 가입할 수 있는지').selectOption({ label: 방식 });
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: '변경 사항을 저장' }).click()]);
  await page.getByText('성공적으로 설정되었습니다').or(page.getByRole('heading', { name: '서버 설정' })).first().waitFor();
}

interface 열린가입폼 {
  보내기: () => Promise<void>;
  닫기: () => Promise<void>;
}
async function 가입폼열기(서버: string, 아이디: string, 이메일: string, 암호: string, 가입이유: string | undefined): Promise<열린가입폼> {
  const 창 = await request.newContext({ baseURL: 서버, extraHTTPHeaders: { 'Accept-Language': 'ko-KR,ko;q=0.9' } });
  try {
    let 글 = await (await 창.get('/auth/sign_up')).text();
    if (!글.includes('name="user[email]"')) {
      const 수락값 = /name="accept"[^>]*value="([^"]*)"/.exec(글)?.[1] ?? /value="([^"]*)"[^>]*name="accept"/.exec(글)?.[1];
      if (수락값 === undefined) throw new Error('가입 화면의 규칙 수락 값을 못 읽었다');
      const 수락토큰 = /name="authenticity_token" value="([^"]+)"/.exec(글)?.[1] ?? '';
      const 수락 = await 창.post('/auth/acceptance', { form: { authenticity_token: 수락토큰, accept: 수락값 } });
      글 = await 수락.text();
      if (!글.includes('name="user[email]"')) throw new Error(`규칙 수락 뒤에도 가입 폼이 없다 — ${수락.status()}`);
    }
    const 연시각 = Date.now();
    const 토큰 = /name="authenticity_token" value="([^"]+)"/.exec(글)?.[1];
    if (토큰 === undefined) throw new Error('가입 폼 토큰을 못 읽었다');
    const 동의 = /name="accept"[^>]*value="([^"]*)"/.exec(글)?.[1] ?? '';
    while (Date.now() - 연시각 < 3500) await new Promise((끝) => setTimeout(끝, 250));
    const 칸: Record<string, string> = {
      authenticity_token: 토큰,
      'user[account_attributes][username]': 아이디,
      'user[email]': 이메일,
      'user[password]': 암호,
      'user[password_confirmation]': 암호,
      'user[agreement]': '1',
      accept: 동의,
    };
    if (가입이유 !== undefined) 칸['user[invite_request_attributes][text]'] = 가입이유;
    return {
      보내기: async () => {
        const 응답 = await 창.post('/auth', { form: 칸, maxRedirects: 0 });
        if (응답.status() !== 302) throw new Error(`가입 실패 — ${응답.status()} ${/flash-message alert">\s*<strong>([^<]+)/.exec(await 응답.text())?.[1] ?? ''}`);
      },
      닫기: () => 창.dispose(),
    };
  } catch (오류) {
    await 창.dispose();
    throw 오류;
  }
}

async function 폼으로가입(서버: string, 아이디: string, 이메일: string, 암호: string, 가입이유: string | undefined): Promise<void> {
  const 폼 = await 가입폼열기(서버, 아이디, 이메일, 암호, 가입이유);
  try {
    await 폼.보내기();
  } finally {
    await 폼.닫기();
  }
}

export async function 로컬계정만들기(page: Page, 설정: { 승인대기?: boolean; 가입이유?: string; 승인대기중에?: (계정: 만든계정) => Promise<void> } = {}): Promise<만든계정> {
  const 서버 = new URL(page.url().startsWith('http') ? page.url() : (process.env.PLATFORM_BASE_URL ?? '')).origin;
  const 새이름 = (): { 아이디: string; 이메일: string; 암호: string } => {
    const 아이디 = 고유이름('mdo');
    return { 아이디, 이메일: `${아이디}@maxihan.com`, 암호: `Mdo-${고유이름('p')}-9!` };
  };
  if (설정.승인대기 === true) {
    for (let 차례 = 1; ; 차례 += 1) {
      const { 아이디, 이메일, 암호 } = 새이름();
      const 폼 = await 가입폼열기(서버, 아이디, 이메일, 암호, 설정.가입이유);
      let 만든것: 만든계정 | undefined;
      try {
        await 가입방식바꾸기(page, '가입하려면 승인이 필요함');
        await 폼.보내기();
        만든것 = { 번호: await 계정번호찾기(page, 아이디), 아이디, 이메일, 암호 };
        if (!(await 계정승인여부(page, 만든것.번호))) {
          if (설정.승인대기중에 !== undefined) await 설정.승인대기중에(만든것);
          if (!(await 계정승인여부(page, 만든것.번호))) return 만든것;
        }
      } finally {
        await 폼.닫기();
        await 가입방식바꾸기(page, '누구나 가입 할 수 있음');
      }
      if (만든것 !== undefined) await 계정지우기(page, 만든것.번호);
      if (차례 >= 4) throw new Error('다른 실행이 가입 방식을 되돌려 승인 대기 계정을 4번 못 만들었다');
      await new Promise((끝) => setTimeout(끝, 500 + Math.random() * 2500));
    }
  }
  const { 아이디, 이메일, 암호 } = 새이름();
  for (let 차례 = 1; ; 차례 += 1) {
    try {
      await 폼으로가입(서버, 아이디, 이메일, 암호, 설정.가입이유);
      break;
    } catch (오류) {
      if (차례 >= 3) throw new Error(`가입 3번 실패 — ${오류 instanceof Error ? 오류.message : String(오류)}`);
      await new Promise((끝) => setTimeout(끝, 2000));
    }
  }
  const 번호 = await 계정번호찾기(page, 아이디);
  if (!(await 계정승인여부(page, 번호))) await 계정조치풀기(page, 번호, 'approve');
  return { 번호, 아이디, 이메일, 암호 };
}
