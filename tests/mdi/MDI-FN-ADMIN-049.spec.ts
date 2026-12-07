import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 허용도메인만들기, 허용도메인지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-049',
  name: "어드민 키로 만든 허용 도메인의 GET /api/v1/admin/domain_allows/{id} 호출 시 허용 도메인의 domain 이 만든 도메인으로 반환된다",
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
    await test.step("어드민 키로 만든 허용 도메인의 GET /api/v1/admin/domain_allows/{id} 호출", async () => {
      const 응답 = await admin.get(`/api/v1/admin/domain_allows/${번호}`);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("허용 도메인의 domain 이 만든 도메인으로 반환된다", 몸.domain, 도메인);
    });
  } finally {
    await 허용도메인지우기(admin, 번호);
  }
});
