import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 이메일도메인차단만들기, 이메일도메인차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-059',
  name: "어드민 키로 domain 으로 POST /api/v1/admin/email_domain_blocks 호출 후 목록 조회 시 이메일 도메인 차단 목록에 만든 도메인이 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  const 도메인 = `${고유이름('mailblock')}.example`;
  let 번호 = '';
  try {
    await test.step("어드민 키로 domain 으로 POST /api/v1/admin/email_domain_blocks 호출 후 목록 조회", async () => {
      번호 = (await 이메일도메인차단만들기(admin, 도메인)).id;
      const 응답 = await admin.get('/api/v1/admin/email_domain_blocks?limit=200');
      const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
      await verify("이메일 도메인 차단 목록에 만든 도메인이 반환된다", 목록.some((항목) => 항목.domain === 도메인), true);
    });
  } finally {
    await 이메일도메인차단지우기(admin, 번호);
  }
});
