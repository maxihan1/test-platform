import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 도메인차단만들기, 도메인차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-044',
  name: "어드민 키로 만든 도메인 차단을 DELETE /api/v1/admin/domain_blocks/{id} 로 삭제 후 조회 시 삭제한 도메인 차단 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험 도메인 차단 1건 등록 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  const 도메인 = `${고유이름('block')}.example`;
  try {
    await test.step('시험 도메인 차단 만들기', async () => {
      번호 = (await 도메인차단만들기(admin, { domain: 도메인, severity: 'silence' })).id;
      await verify('준비한 대상 번호가 조회된다', 번호 === '', false, { blocker: true });
    });
    await test.step("어드민 키로 만든 도메인 차단을 DELETE /api/v1/admin/domain_blocks/{id} 로 삭제 후 조회", async () => {
      await admin.delete(`/api/v1/admin/domain_blocks/${번호}`);
      const 응답 = await admin.get(`/api/v1/admin/domain_blocks/${번호}`);
      await verify("삭제한 도메인 차단 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 도메인차단지우기(admin, 번호);
  }
});
