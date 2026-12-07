import { defineCase, test, verify } from '@platform/kit';

import { 시험IP, IP차단만들기, IP차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-069',
  name: "어드민 키로 만든 IP 차단을 severity=sign_up_block 으로 PUT /api/v1/admin/ip_blocks/{id} 수정 시 IP 차단의 severity 가 sign_up_block 으로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험 IP 차단 1건 등록 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  const 주소 = 시험IP();
  try {
    await test.step('시험 IP 차단 만들기', async () => {
      번호 = (await IP차단만들기(admin, { ip: 주소, severity: 'sign_up_requires_approval' })).id;
      await verify('준비한 대상 번호가 조회된다', 번호 === '', false, { blocker: true });
    });
    await test.step("어드민 키로 만든 IP 차단을 severity=sign_up_block 으로 PUT /api/v1/admin/ip_blocks/{id} 수정", async () => {
      const 응답 = await admin.put(`/api/v1/admin/ip_blocks/${번호}`, { data: { severity: 'sign_up_block' } });
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("IP 차단의 severity 가 sign_up_block 으로 반환된다", 몸.severity, 'sign_up_block');
    });
  } finally {
    await IP차단지우기(admin, 번호);
  }
});
