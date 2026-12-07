import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 관리계정조회, 관리계정조치, 관리계정풀기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-013',
  name: "민감 표시한 두 번째 사용자에 POST /api/v1/admin/accounts/{id}/unsensitive 호출 시 두 번째 사용자의 sensitized 가 false 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "두 번째 사용자 계정 등록 상태"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 계정 = '';
  await test.step('두 번째 사용자 계정 번호 조회', async () => {
    계정 = (await 내계정(request, params.user2Password)).id;
    await verify('준비한 대상 번호가 조회된다', 계정 === '', false, { blocker: true });
  });
  try {
    await test.step('두 번째 사용자 민감 표시 조치 후 상세 조회', async () => {
      await 관리계정조치(admin, 계정, 'sensitive');
      const 상세 = await 관리계정조회(admin, 계정);
      await verify('두 번째 사용자의 sensitized 가 true 로 조회된다', 상세.body.sensitized, true, { blocker: true });
    });
    await test.step("민감 표시한 두 번째 사용자에 POST /api/v1/admin/accounts/{id}/unsensitive 호출", async () => {
      const 결과 = await 관리계정풀기(admin, 계정, 'unsensitive');
      await verify("두 번째 사용자의 sensitized 가 false 로 반환된다", 결과.body.sensitized, false);
    });
  } finally {
    await 관리계정풀기(admin, 계정, 'unsensitive');
  }
});
