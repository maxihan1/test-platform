import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 이메일해시차단만들기, 이메일해시차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-082',
  name: "어드민 키로 차단한 email 로 POST /api/v1/admin/canonical_email_blocks/test 호출 시 검사 결과에 차단한 해시가 1건 이상 반환된다",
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
    await test.step("어드민 키로 차단한 email 로 POST /api/v1/admin/canonical_email_blocks/test 호출", async () => {
      const 응답 = await admin.post('/api/v1/admin/canonical_email_blocks/test', { data: { email: 이메일 } });
      const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
      await verify("검사 결과에 차단한 해시가 1건 이상 반환된다", 목록.filter((항목) => 항목.canonical_email_hash === 해시).length >= 1, true);
    });
  } finally {
    await 이메일해시차단지우기(admin, 번호);
  }
});
