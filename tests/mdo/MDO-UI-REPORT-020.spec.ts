import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-020',
  name: '[할당 해제] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;

  try {
    await test.step('미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('[나에게 할당하기] 링크가 노출된다', await 상세.나에게할당하기.isVisible(), true, { blocker: true });
    });

    await test.step('[나에게 할당하기] 선택', async () => {
      await 상세.나에게할당하기누르기();
      await verify('[할당 해제] 링크가 노출된다', await 상세.할당해제뜸(), true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
