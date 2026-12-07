import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 도메인차단만들기, 도메인차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-040',
  name: "어드민 키로 domain · severity=silence 로 POST /api/v1/admin/domain_blocks 호출 후 조회 · 삭제 · 다시 조회 시 삭제 뒤 GET /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  const 도메인 = `${고유이름('block')}.example`;
  let 번호 = '';
  try {
    await test.step("어드민 키로 domain · severity=silence 로 POST /api/v1/admin/domain_blocks 호출 후 조회 · 삭제 · 다시 조회", async () => {
      번호 = (await 도메인차단만들기(admin, { domain: 도메인, severity: 'silence' })).id;
      await verify('만든 도메인 차단 번호가 조회된다', 번호 === '', false, { blocker: true });
      const 조회 = await admin.get(`/api/v1/admin/domain_blocks/${번호}`);
      await verify('만든 도메인 차단 조회 응답 코드가 200 으로 반환된다', 조회.status(), 200);
      const 조회몸 = (await 조회.json()) as Record<string, unknown>;
      await verify('만든 도메인 차단의 severity 가 silence 로 조회된다', 조회몸.severity, 'silence');
      await admin.delete(`/api/v1/admin/domain_blocks/${번호}`);
      const 다시조회 = await admin.get(`/api/v1/admin/domain_blocks/${번호}`);
      await verify("삭제 뒤 GET /api/v1/admin/domain_blocks/{id} 응답 코드가 404 로 반환된다", 다시조회.status(), 404);
    });
  } finally {
    await 도메인차단지우기(admin, 번호);
  }
});
