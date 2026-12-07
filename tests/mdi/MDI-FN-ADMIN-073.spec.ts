import { defineCase, test, verify } from '@platform/kit';

import { IP차단만들기, IP차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-073',
  name: "ip=not-an-ip 로 POST /api/v1/admin/ip_blocks 호출 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  try {
    await test.step("ip=not-an-ip 로 POST /api/v1/admin/ip_blocks 호출", async () => {
      const 결과 = await IP차단만들기(admin, { ip: 'not-an-ip', severity: 'sign_up_block' });
      번호 = 결과.id;
      await verify("응답 코드가 422 로 반환된다", 결과.status, 422);
    });
  } finally {
    await IP차단지우기(admin, 번호);
  }
});
