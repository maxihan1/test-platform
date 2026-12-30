import { defineCase, test, verify } from '@platform/kit';

import { IP차단만들기, IP차단지우기, 관리계정조회 } from './helpers/admin.helper.js';
import { 가입계정지우기, 가짜IP, 관리계정찾기, 신규계정가입 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-125',
  name: "어드민 키로 승인 대기 계정에 POST /api/v1/admin/accounts/{id}/approve 호출 후 조회 시 계정의 approved 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "승인 대기인 신규 가입 계정 1건"],
  params: null,
  expected: null,
});

test(spec, async ({ admin, request }) => {
  const ip = 가짜IP();
  let 차단번호 = '';
  let 이름 = '';
  let 번호 = '';
  try {
    await test.step('시험용 IP 하나에 severity=sign_up_requires_approval 차단 등록', async () => {
      const 차단 = await IP차단만들기(admin, { ip: `${ip}/32`, severity: 'sign_up_requires_approval', expires_in: 86400, comment: 'qa-MDI' });
      차단번호 = 차단.id;
      await verify('차단의 severity 가 sign_up_requires_approval 로 반환된다', 차단.body.severity, 'sign_up_requires_approval', { blocker: true });
    });
    await test.step('승인이 필요한 IP 로 신규 계정 가입', async () => {
      const 가입 = await 신규계정가입(request, ip);
      이름 = 가입.이름;
      await verify('가입 응답 코드가 200 으로 반환된다', 가입.status, 200, { blocker: true });
      const 계정 = await 관리계정찾기(admin, 이름);
      번호 = String(계정?.id ?? '');
      await verify('가입한 계정의 approved 가 false 로 조회된다', 계정?.approved, false, { blocker: true });
    });
    await test.step("어드민 키로 승인 대기 계정에 POST /api/v1/admin/accounts/{id}/approve 호출 후 조회", async () => {
      const 승인 = await admin.post(`/api/v1/admin/accounts/${번호}/approve`);
      await verify('승인 응답 코드가 200 으로 반환된다', 승인.status(), 200);
      await verify("계정의 approved 가 true 로 반환된다", (await 관리계정조회(admin, 번호)).body.approved, true);
    });
  } finally {
    await 가입계정지우기(admin, 이름);
    await IP차단지우기(admin, 차단번호);
  }
});
