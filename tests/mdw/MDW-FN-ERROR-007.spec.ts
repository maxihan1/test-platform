import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 글올리기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 해시태그사용바꾸기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-007',
  name: '그 해시태그가 든 글 게시 시 "허용되지 않은 해시태그를 포함하고 있습니다:" 문구가 노출된다',
  precondition: ['관리자가 허용하지 않은 해시태그'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 오류 = new 오류화면(page);
  const 태그 = `tcexplore${Date.now().toString(36)}`;
  const 머리 = 'MDW-FN-ERROR-007 허용 안 된 해시태그';
  let 관리창: Page | undefined;
  let 첫글 = '';
  let 막음 = false;

  try {
    await test.step('관리자가 허용하지 않은 해시태그 준비', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      첫글 = (await 글올리기(page, `${머리} #${태그}`, { 공개범위: 'private' })).id;
      관리창 = await 다른계정새창(page, params.adminId, params.adminPassword, true);
      await 해시태그사용바꾸기(관리창, 태그, false);
      막음 = true;
      await 홈.열기();
      await verify('게시물 작성 상자가 노출된다', await 홈.작성.입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('그 해시태그가 든 글 게시', async () => {
      await 홈.작성.쓰기(`${머리} 다시 #${태그}`);
      await 홈.작성.게시.click();
      const 떴다 = await 오류.알림띠('허용되지 않은 해시태그를 포함하고 있습니다:').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"허용되지 않은 해시태그를 포함하고 있습니다:" 문구가 노출된다', 떴다, true);
    });
  } finally {
    if (관리창) {
      if (막음) await 해시태그사용바꾸기(관리창, 태그, true);
      await 관리창.context().close();
    }
    if (첫글) await 글지우기(page, 첫글);
    await 내글지우기(page, 머리);
  }
});
