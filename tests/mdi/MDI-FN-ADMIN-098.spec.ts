import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 태그번호 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-098',
  name: "어드민 키로 가을 태그에 POST /api/v1/admin/trends/tags/{id}/approve 호출 시 태그의 requires_review 가 false 로 반환된다",
  apiDoc: 1,
  held: '보류 — API 문서에 없는 관리 경로',
  precondition: ["어드민 키 보유", "가을 태그 유행 검토 대기 상태"],
  params: z.object({
    관리경로: z.string().describe('인기 태그 승인 관리 API 경로 — {id} 자리에 태그 번호가 들어간다 · API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 태그 = '';
  await test.step('가을 태그 번호 조회', async () => {
    태그 = await 태그번호(request, '가을');
    await verify('준비한 대상 번호가 조회된다', 태그 === '', false, { blocker: true });
  });
  await test.step('인기 태그 후보에서 가을 태그 검토 상태 조회', async () => {
    const 응답 = await admin.get('/api/v1/admin/trends/tags');
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    const 가을 = 목록.find((항목) => 항목.name === '가을');
    await verify('가을 태그의 requires_review 가 true 로 조회된다', 가을?.requires_review, true, { blocker: true });
  });
  await test.step("어드민 키로 가을 태그에 POST /api/v1/admin/trends/tags/{id}/approve 호출", async () => {
    const 응답 = await admin.post(params.관리경로.replace('{id}', 태그));
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("태그의 requires_review 가 false 로 반환된다", 몸.requires_review, false);
  });
});
