import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 이메일해시차단만들기, 이메일해시차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-078',
  name: "어드민 키로 email 로 POST /api/v1/admin/canonical_email_blocks 호출 시 응답에 canonical_email_hash 가 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  const 이메일 = `${고유이름('block')}@example.com`;
  let 번호 = '';
  try {
    await test.step("어드민 키로 email 로 POST /api/v1/admin/canonical_email_blocks 호출", async () => {
      const 차단 = await 이메일해시차단만들기(admin, 이메일);
      번호 = 차단.id;
      await verify("응답에 canonical_email_hash 가 반환된다", typeof 차단.body.canonical_email_hash === 'string' && 차단.body.canonical_email_hash !== '', true);
    });
  } finally {
    await 이메일해시차단지우기(admin, 번호);
  }
});
