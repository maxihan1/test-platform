import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인기링크후보번호 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-102',
  name: "어드민 키로 인기 링크 후보에 POST /api/v1/admin/trends/links/{id}/approve 호출 시 링크 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  held: '보류 — 승인할 인기 링크 후보가 없고 관리 경로가 API 문서에 없다',
  precondition: ["어드민 키 보유", "인기 링크 후보 1건 이상"],
  params: z.object({
    관리경로: z.string().describe('인기 링크 승인 관리 API 경로 — {id} 자리에 링크 번호가 들어간다 · API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ admin, params }) => {
  let 링크 = '';
  await test.step('인기 링크 후보 번호 조회', async () => {
    링크 = await 인기링크후보번호(admin);
    await verify('준비한 대상 번호가 조회된다', 링크 === '', false, { blocker: true });
  });
  await test.step("어드민 키로 인기 링크 후보에 POST /api/v1/admin/trends/links/{id}/approve 호출", async () => {
    const 응답 = await admin.post(params.관리경로.replace('{id}', 링크));
    await verify("링크 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
