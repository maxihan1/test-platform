import { defineCase, test, verify } from '@platform/kit';

import { 고유이름 } from './helpers/api.helper.js';
import { 도메인차단만들기, 도메인차단지우기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-046',
  name: "이미 차단한 도메인을 POST /api/v1/admin/domain_blocks 로 다시 차단 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "시험 도메인 차단 1건 등록 상태"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  const 도메인 = `${고유이름('block')}.example`;
  let 다른번호 = '';
  try {
    await test.step('시험 도메인 차단 만들기', async () => {
      번호 = (await 도메인차단만들기(admin, { domain: 도메인, severity: 'silence' })).id;
      await verify('준비한 대상 번호가 조회된다', 번호 === '', false, { blocker: true });
    });
    await test.step("이미 차단한 도메인을 POST /api/v1/admin/domain_blocks 로 다시 차단", async () => {
      const 다시 = await 도메인차단만들기(admin, { domain: 도메인, severity: 'silence' });
      다른번호 = 다시.id;
      await verify("응답 코드가 422 로 반환된다", 다시.status, 422);
    });
  } finally {
    await 도메인차단지우기(admin, 번호);
    await 도메인차단지우기(admin, 다른번호);
  }
});
