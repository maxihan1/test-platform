import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 이메일해시차단만들기, 이메일해시차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-076',
  name: "어드민 키로 만든 정규화 이메일 차단의 GET /api/v1/admin/canonical_email_blocks/{id} 호출 시 차단의 canonical_email_hash 가 만든 값으로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험 정규화 이메일 차단 1건 등록 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  const 이메일 = `${고유이름('block')}@example.com`;
  let 해시 = '';
  try {
    await test.step('시험 정규화 이메일 차단 만들기', async () => {
      const 차단 = await 이메일해시차단만들기(admin, 이메일);
      번호 = 차단.id;
      해시 = typeof 차단.body.canonical_email_hash === 'string' ? 차단.body.canonical_email_hash : '';
      await verify('준비한 대상 번호가 조회된다', 번호 === '', false, { blocker: true });
    });
    await test.step("어드민 키로 만든 정규화 이메일 차단의 GET /api/v1/admin/canonical_email_blocks/{id} 호출", async () => {
      const 응답 = await admin.get(`/api/v1/admin/canonical_email_blocks/${번호}`);
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("차단의 canonical_email_hash 가 만든 값으로 반환된다", 몸.canonical_email_hash, 해시);
    });
  } finally {
    await 이메일해시차단지우기(admin, 번호);
  }
});
