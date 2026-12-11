import { defineCase, test, verify } from '@platform/kit';
import type { Locator } from '@playwright/test';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 리스트만들기화면 } from './pages/list-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-005',
  name: '리스트 만들기 응답 500 상태에서 [만들기] 선택 시 화면이 깨지지 않고 오류 알림이 노출된다',
  precondition: ['일반 회원 로그인 상태', '리스트 만들기 응답 500 모킹'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

async function 잠깐보였나(대상: Locator, 초: number): Promise<boolean> {
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    if (await 대상.isVisible()) return true;
    await new Promise((쉼) => setTimeout(쉼, 200));
  }
  return false;
}

test(spec, async ({ page, params }) => {
  const 만들기 = new 리스트만들기화면(page);
  const 웹 = new 계정확인웹화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 리스트 만들기 응답 500 모킹', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 만들기.열기();
      await 만들기.이름입력('MDW-FN-LIST-005 서버 실패');
      풀기 = await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'POST' && /^\/api\/v1\/lists$/.test(주소.pathname), { 상태: 500, json: { error: 'Internal Server Error' } });
      await verify('리스트 이름이 입력된다', await 만들기.이름길이() > 0, true, { blocker: true });
    });

    await test.step('리스트 만들기 응답 500 상태에서 [만들기] 선택', async () => {
      await 만들기.만들기누르기();
      const 오류알림보였나 = 잠깐보였나(웹.알림띠('Internal Server Error'), 5);
      const 알림 = await verify('오류 알림이 노출된다', await 오류알림보였나, true);
      const 화면 = await verify('리스트 만들기 화면이 깨지지 않는다', await 만들기.이름칸.isVisible(), true);
      await verify('화면이 깨지지 않고 오류 알림이 노출된다', 알림 && 화면, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
