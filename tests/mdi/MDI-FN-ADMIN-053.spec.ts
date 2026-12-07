import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 허용도메인만들기, 허용도메인지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-053',
  name: "어드민 키로 만든 허용 도메인을 DELETE /api/v1/admin/domain_allows/{id} 로 삭제 후 조회 시 삭제한 허용 도메인 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험 허용 도메인 1건 등록 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  const 도메인 = `${고유이름('allow')}.example`;
  try {
    await test.step('시험 허용 도메인 만들기', async () => {
      번호 = (await 허용도메인만들기(admin, 도메인)).id;
      await verify('준비한 대상 번호가 조회된다', 번호 === '', false, { blocker: true });
    });
    await test.step("어드민 키로 만든 허용 도메인을 DELETE /api/v1/admin/domain_allows/{id} 로 삭제 후 조회", async () => {
      await admin.delete(`/api/v1/admin/domain_allows/${번호}`);
      const 응답 = await admin.get(`/api/v1/admin/domain_allows/${번호}`);
      await verify("삭제한 허용 도메인 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 허용도메인지우기(admin, 번호);
  }
});
