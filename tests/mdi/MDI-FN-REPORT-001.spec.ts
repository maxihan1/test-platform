import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 신고만들기, 신고해결 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-REPORT-001',
  name: "qa_feat_03 계정을 account_id · comment · category=other 로 POST /api/v1/reports 신고 시 응답의 target_account 가 qa_feat_03 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ admin, request, params }) => {
  let 계정 = '';
  let 신고 = '';
  try {
    await test.step('qa_feat_03 계정 번호 조회', async () => {
      계정 = await 계정번호(request, 'qa_feat_03');
      await verify('qa_feat_03 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
    });
    await test.step("qa_feat_03 계정을 account_id · comment · category=other 로 POST /api/v1/reports 신고", async () => {
      const 만든 = await 신고만들기(request, params.user1Password, { account_id: 계정, comment: 'qa 신고 확인', category: 'other' });
      신고 = 만든.id;
      await verify("응답의 target_account 가 qa_feat_03 으로 반환된다", (만든.body.target_account as { acct?: unknown } | undefined)?.acct, 'qa_feat_03');
    });
  } finally {
    await 신고해결(admin, 신고);
  }
});
