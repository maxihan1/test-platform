import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-006',
  name: '신고 상세 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 spam_shop 미해결 신고 · 신고 목록 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면(page);
  let 번호: string | undefined;

  try {
    await test.step('신고 목록 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'spam_shop');
      await 화면.열기();
      await verify('spam_shop 신고 카드가 노출된다', await 화면.계정링크('spam_shop').isVisible(), true, { blocker: true });
    });

    await test.step('spam_shop 신고 줄 선택', async () => {
      await 화면.카드신고줄선택('spam_shop');
      await verify('신고 상세 화면으로 이동한다', /^신고 #\d+$/.test(((await 화면.틀.제목.textContent()) ?? '').trim()), true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
