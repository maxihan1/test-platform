import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기, 신고해결 } from './helpers/admin-api.helper.js';
import { 미해결신고수세기, 신고여럿만들기 } from './helpers/report-batch.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-003',
  name: '신고 목록 화면 진입 시 신고 줄이 40건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 미해결 신고 41건 이상'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면(page);
  let 계정: 만든계정 | undefined;
  const 만든신고: string[] = [];

  try {
    await test.step('미해결 신고 41건 이상 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 신고여럿만들기(page, 계정.아이디, Math.max(1, 41 - (await 미해결신고수세기(page))), 만든신고);
      await verify('미해결 신고가 41건 이상이다', (await 미해결신고수세기(page)) >= 41, true, { blocker: true });
    });

    await test.step('신고 목록 화면 진입', async () => {
      await 화면.열기();
      await verify('[다음] 쪽 링크가 노출된다', await 화면.다음쪽.isVisible(), true, { blocker: true });
      await verify('신고 줄이 40건 표시된다', await 화면.신고줄들.count(), 40);
    });
  } finally {
    await Promise.all(만든신고.map((번호) => 신고해결(page, 번호)));
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
