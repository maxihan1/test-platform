import { defineCase, test, verify } from '@platform/kit';

import { IP차단만들기, IP차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-067',
  name: "어드민 키로 ip=192.0.2.0/24 · severity=sign_up_requires_approval 로 POST /api/v1/admin/ip_blocks 호출 후 조회 시 만든 IP 차단의 severity 가 sign_up_requires_approval 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  try {
    await test.step("어드민 키로 ip=192.0.2.0/24 · severity=sign_up_requires_approval 로 POST /api/v1/admin/ip_blocks 호출 후 조회", async () => {
      번호 = (await IP차단만들기(admin, { ip: '192.0.2.0/24', severity: 'sign_up_requires_approval' })).id;
      await verify('만든 IP 차단 번호가 조회된다', 번호 === '', false, { blocker: true });
      const 응답 = await admin.get(`/api/v1/admin/ip_blocks/${번호}`);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("만든 IP 차단의 severity 가 sign_up_requires_approval 로 반환된다", 몸.severity, 'sign_up_requires_approval');
    });
  } finally {
    await IP차단지우기(admin, 번호);
  }
});
