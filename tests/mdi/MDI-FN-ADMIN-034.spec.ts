import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고해결 } from './helpers/api.helper.js';
import { 시험계정신고 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-034',
  name: "해결한 신고에 POST /api/v1/admin/reports/{id}/reopen 호출 시 신고의 action_taken 이 false 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "일반 회원이 qa_feat_ 계정을 신고한 상태"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 신고 = '';
  try {
    await test.step('일반 회원 토큰으로 qa_feat_07 신고', async () => {
      const 만든신고 = await 시험계정신고(request, params.user1Password, 'qa_feat_07');
      신고 = 만든신고.id;
      await verify('준비한 신고 번호가 조회된다', 신고 === '', false, { blocker: true });
    });
    await test.step('신고 해결 처리', async () => {
      const 응답 = await admin.post(`/api/v1/admin/reports/${신고}/resolve`);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify('신고의 action_taken 이 true 로 조회된다', 몸.action_taken, true, { blocker: true });
    });
    await test.step("해결한 신고에 POST /api/v1/admin/reports/{id}/reopen 호출", async () => {
      const 응답 = await admin.post(`/api/v1/admin/reports/${신고}/reopen`);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("신고의 action_taken 이 false 로 반환된다", 몸.action_taken, false);
    });
  } finally {
    await 신고해결(admin, 신고);
  }
});
