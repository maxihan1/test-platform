import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 신고만들기, 신고해결 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-REPORT-006',
  name: "category=spam 과 rule_ids[]=900001 로 POST /api/v1/reports 신고 시 신고의 category 가 violation 이고 rule_ids 가 900001 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "번호가 900001 인 서버 규칙 존재"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ admin, request, params }) => {
  let 계정 = '';
  let 신고 = '';
  try {
    await test.step('qa_feat_17 계정 번호 조회', async () => {
      계정 = await 계정번호(request, 'qa_feat_17');
      await verify('qa_feat_17 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
    });
    await test.step("category=spam 과 rule_ids[]=900001 로 POST /api/v1/reports 신고", async () => {
      const 만든 = await 신고만들기(request, params.user1Password, { account_id: 계정, comment: 'qa-규칙 위반 신고', category: 'spam', rule_ids: ['900001'] });
      신고 = 만든.id;
      const 종류 = await verify('신고의 category 가 violation 으로 반환된다', 만든.body.category, 'violation');
      const 규칙 = await verify('신고의 rule_ids 가 900001 하나로 반환된다', JSON.stringify(만든.body.rule_ids), '["900001"]');
      await verify("신고의 category 가 violation 이고 rule_ids 가 900001 로 반환된다", 종류 && 규칙, true);
    });
  } finally {
    await 신고해결(admin, 신고);
  }
});
