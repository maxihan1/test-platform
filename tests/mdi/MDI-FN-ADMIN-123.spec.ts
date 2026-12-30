import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리계정조치, 관리계정조회 } from './helpers/admin.helper.js';
import { 본문읽기, 인증머리 } from './helpers/api.helper.js';
import { 가입계정지우기, 관리계정찾기, 신규계정가입 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-123',
  name: "Moderator 토큰으로 정지된 계정에 DELETE /api/v1/admin/accounts/{id} 호출 시 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "Moderator 토큰 보유", "신규 가입 계정 1건 정지 상태"],
  params: z.object({
    moderatorPassword: z.string().describe('Moderator 토큰').optional().meta({ secret: true, account: 'Moderator' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request, params }) => {
  let 이름 = '';
  let 번호 = '';
  try {
    await test.step('신규 계정 가입 후 어드민 키로 정지', async () => {
      const 가입 = await 신규계정가입(request);
      이름 = 가입.이름;
      await verify('가입 응답 코드가 200 으로 반환된다', 가입.status, 200, { blocker: true });
      번호 = String((await 관리계정찾기(admin, 이름))?.id ?? '');
      await 관리계정조치(admin, 번호, 'suspend');
      await verify('가입한 계정의 suspended 가 true 로 조회된다', (await 관리계정조회(admin, 번호)).body.suspended, true, { blocker: true });
    });
    await test.step("Moderator 토큰으로 정지된 계정에 DELETE /api/v1/admin/accounts/{id} 호출", async () => {
      const 응답 = await request.delete(`/api/v1/admin/accounts/${번호}`, { headers: 인증머리(params.moderatorPassword) });
      const 코드 = await verify('Moderator 의 삭제 응답 코드가 403 으로 반환된다', 응답.status(), 403);
      const 오류 = await verify('Moderator 의 삭제 응답 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
      await verify('계정이 지워지지 않고 조회된다', (await 관리계정조회(admin, 번호)).status, 200);
      await verify("응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다", 코드 && 오류, true);
    });
    await test.step("어드민 키로 정지된 계정에 DELETE /api/v1/admin/accounts/{id} 호출", async () => {
      const 삭제 = await admin.delete(`/api/v1/admin/accounts/${번호}`);
      await verify("어드민 키의 삭제 응답 코드가 200 으로 반환된다", 삭제.status(), 200);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
  }
});
