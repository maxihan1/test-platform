import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 내번호 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import type { Page } from '@playwright/test';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-003',
  name: '신규 가입 계정이 조용한 공개 글 게시 시 두 번째 사용자 [홈]에 그 글이 표시된다',
  precondition: ['신규 가입 계정을 팔로우한 두 번째 사용자'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 머리 = 'MDW-FN-VISIBLE-003 조용한 공개 글';
  let 둘째: Page | undefined;
  let 사용자명 = '';

  try {
    await test.step('신규 가입 계정을 두 번째 사용자가 팔로우', async () => {
      사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
      await 관계바꾸기(둘째, 사용자명, 'follow');
      await verify('신규 가입 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
    });

    await test.step('신규 가입 계정이 조용한 공개 글 게시', async () => {
      if (!둘째) throw new Error('두 번째 사용자 창이 없다');
      await 글올리기(page, 머리, { 공개범위: 'unlisted' });
      const 홈 = new 작성화면(둘째);
      await 홈.열기();
      const 보임 = await 홈.홈문구(머리).waitFor({ timeout: 15_000 }).then(() => true, () => false);
      await verify('두 번째 사용자 [홈]에 그 글이 표시된다', 보임, true);
    });
  } finally {
    if (둘째 && 사용자명) await 관계바꾸기(둘째, 사용자명, 'unfollow');
    if (둘째) await 둘째.context().close();
  }
});
