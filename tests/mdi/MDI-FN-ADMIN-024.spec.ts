import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고해결 } from './helpers/api.helper.js';
import { 시험계정신고 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-024',
  name: "어드민 키로 일반 회원이 만든 신고의 GET /api/v1/admin/reports/{id} 호출 시 신고 상세의 target_account 가 신고한 계정으로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원이 qa_feat_ 계정을 신고한 상태"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 신고 = '';
  let 대상 = '';
  try {
    await test.step('일반 회원 토큰으로 qa_feat_02 신고', async () => {
      const 만든신고 = await 시험계정신고(request, params.user1Password, 'qa_feat_02');
      신고 = 만든신고.id;
      대상 = 만든신고.대상;
      await verify('준비한 신고 번호가 조회된다', 신고 === '', false, { blocker: true });
    });
    await test.step("어드민 키로 일반 회원이 만든 신고의 GET /api/v1/admin/reports/{id} 호출", async () => {
      const 응답 = await admin.get(`/api/v1/admin/reports/${신고}`);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("신고 상세의 target_account 가 신고한 계정으로 반환된다", (몸.target_account as Record<string, unknown> | undefined)?.id, 대상);
    });
  } finally {
    await 신고해결(admin, 신고);
  }
});
