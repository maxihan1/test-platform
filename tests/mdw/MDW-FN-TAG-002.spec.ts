import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 글올리기, 글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-TAG-002',
  name: '쓰인 적 없는 해시태그 화면 진입 시 "이 해시태그는 아직 사용되지 않았습니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);
  const 태그 = `tcexplore${Date.now().toString(36)}`;
  let 창: Page | undefined;

  try {
    await test.step('글이 없는 해시태그 준비', async () => {
      창 = await 다른계정새창(page, params.userId, params.userPassword, true);
      const 글 = await 글올리기(창, `MDW-FN-TAG-002 #${태그}`, { 공개범위: 'private' });
      await 글지우기(창, 글.id);
      await verify('글이 없는 해시태그가 준비된다', 글.id.length > 0, true, { blocker: true });
    });

    await test.step('쓰인 적 없는 해시태그 화면 진입', async () => {
      await 한국어화면(page);
      await 화면.열기(태그);
      const 떴다 = await 화면.아직안씀.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"이 해시태그는 아직 사용되지 않았습니다." 문구가 노출된다', 떴다, true);
    });
  } finally {
    if (창) await 창.context().close();
  }
});
