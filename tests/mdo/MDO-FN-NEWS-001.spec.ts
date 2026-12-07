import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일뉴스레터화면 } from './pages/email-subscriptions.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-NEWS-001',
  name: '"/admin/email_subscriptions" 주소 진입 시 [이메일 뉴스레터] 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    화면제목: z.string().describe('화면 제목').default('이메일 뉴스레터'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 이메일뉴스레터화면(page);

  await test.step('"/admin/email_subscriptions" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('[이메일 뉴스레터] 화면이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', expected.화면제목);
  });
});
