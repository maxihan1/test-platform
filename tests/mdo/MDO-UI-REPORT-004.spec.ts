import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-004',
  name: 'spam_shop 신고 카드에 대상 계정 · [N 개의 참고사항] 링크 · 상태가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 spam_shop 미해결 신고'],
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
      await verify('[신고] 목록 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '신고', { blocker: true });
      const 계정 = await verify('spam_shop 신고 카드에 대상 계정이 노출된다', await 화면.계정링크('spam_shop').isVisible(), true);
      const 정보 = await 화면.카드정보('spam_shop');
      const 참고 = await verify('spam_shop 신고 카드에 [N 개의 참고사항] 링크가 노출된다', 정보.참고사항, true);
      const 상태 = await verify('spam_shop 신고 카드에 상태가 노출된다', 정보.상태 !== '', true);
      await verify('spam_shop 신고 카드에 대상 계정 · [N 개의 참고사항] 링크 · 상태가 노출된다', 계정 && 참고 && 상태, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
