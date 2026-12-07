import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 허용도메인만들기, 허용도메인지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-051',
  name: "어드민 키로 domain 으로 POST /api/v1/admin/domain_allows 호출 후 목록 조회 시 허용 도메인 목록에 만든 도메인이 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  const 도메인 = `${고유이름('allow')}.example`;
  let 번호 = '';
  try {
    await test.step("어드민 키로 domain 으로 POST /api/v1/admin/domain_allows 호출 후 목록 조회", async () => {
      번호 = (await 허용도메인만들기(admin, 도메인)).id;
      const 응답 = await admin.get('/api/v1/admin/domain_allows?limit=200');
      const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
      await verify("허용 도메인 목록에 만든 도메인이 반환된다", 목록.some((항목) => 항목.domain === 도메인), true);
    });
  } finally {
    await 허용도메인지우기(admin, 번호);
  }
});
