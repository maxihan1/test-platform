import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 검토대기인기글번호 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-106',
  name: "어드민 키로 검토 대기 인기 글에 POST /api/v1/admin/trends/statuses/{id}/approve 호출 시 인기 글 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  held: '보류 — API 문서에 없는 관리 경로',
  precondition: ["어드민 키 보유", "유행 검토 대기 글 1건 이상"],
  params: z.object({
    관리경로: z.string().describe('인기 글 승인 관리 API 경로 — {id} 자리에 글 번호가 들어간다 · API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ admin, params }) => {
  let 글 = '';
  await test.step('검토 대기 인기 글 번호 조회', async () => {
    글 = await 검토대기인기글번호(admin);
    await verify('준비한 대상 번호가 조회된다', 글 === '', false, { blocker: true });
  });
  await test.step("어드민 키로 검토 대기 인기 글에 POST /api/v1/admin/trends/statuses/{id}/approve 호출", async () => {
    const 응답 = await admin.post(params.관리경로.replace('{id}', 글));
    await verify("인기 글 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
