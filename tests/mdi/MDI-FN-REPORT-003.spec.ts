import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 신고만들기, 신고해결 } from './helpers/api.helper.js';
import { 글자만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-REPORT-003',
  name: "comment 1,000자로 신고 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('신고 사유 글자 수 — 1~1,000').default(1000),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ admin, request, params }) => {
  let 계정 = '';
  let 신고 = '';
  try {
    await test.step('qa_feat_15 계정 번호 조회', async () => {
      계정 = await 계정번호(request, 'qa_feat_15');
      await verify('qa_feat_15 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
    });
    await test.step("comment 1,000자로 신고", async () => {
      const 만든 = await 신고만들기(request, params.user1Password, { account_id: 계정, comment: 글자만들기(params.글자수), category: 'other' });
      신고 = 만든.id;
      await verify("응답 코드가 200 으로 반환된다", 만든.status, 200);
    });
  } finally {
    await 신고해결(admin, 신고);
  }
});
