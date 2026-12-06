import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-005',
  name: 'spam_shop 신고 줄에 신고자 · 신고 사유 · 게시물 수 · 할당된 중재자가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만들어 나에게 할당한 spam_shop 미해결 신고'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면(page);
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;

  try {
    await test.step('신고 목록 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'spam_shop');
      await 상세.열기(번호);
      await 상세.나에게할당();
      await 화면.열기();
      await verify('spam_shop 신고 카드가 노출된다', await 화면.계정링크('spam_shop').isVisible(), true, { blocker: true });
      const 정보 = await 화면.카드정보('spam_shop');
      const 신고자 = await verify('spam_shop 신고 줄에 신고자가 노출된다', 정보.신고자, true);
      const 사유 = await verify('spam_shop 신고 줄에 신고 사유가 노출된다', 정보.사유, true);
      const 게시물 = await verify('spam_shop 신고 줄에 게시물 수가 노출된다', 정보.게시물수, true);
      const 중재자 = await verify('spam_shop 신고 줄에 할당된 중재자가 노출된다', 정보.중재자, true);
      await verify('spam_shop 신고 줄에 신고자 · 신고 사유 · 게시물 수 · 할당된 중재자가 노출된다', 신고자 && 사유 && 게시물 && 중재자, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
