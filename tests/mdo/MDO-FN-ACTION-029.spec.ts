import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고상세화면계정 } from './pages/report-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-029',
  name: '그 신고 상세에서 [미해결로 표시] 선택 시 신고 [상태]가 "미해결" 로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만들고 해결한 qa_user2 신고'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    상태: z.string().describe('미해결로 표시한 뒤 신고 상태').default('미해결'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 신고 = new 신고상세화면계정(page);
  let 신고번호 = '';

  try {
    await test.step('qa_user2 신고 만들고 해결', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      신고번호 = await 신고만들기(page, params.대상아이디);
      await 신고해결(page, 신고번호);
      await 신고.열기(신고번호);
      await verify('[미해결로 표시] 링크가 노출된다', await 신고.미해결로표시.isVisible(), true, { blocker: true });
    });

    await test.step('그 신고 상세에서 [미해결로 표시] 선택', async () => {
      await 신고.미해결로표시누르기();
      await 신고.열기(신고번호);
      await verify('신고 [상태]가 "미해결" 로 표시된다', await 신고.상태(), expected.상태);
    });
  } finally {
    if (신고번호 !== '') await 신고해결(page, 신고번호).catch(() => undefined);
  }
});
