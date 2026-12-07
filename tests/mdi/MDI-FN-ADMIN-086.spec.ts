import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 태그번호 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-086',
  name: "어드민 키로 카페 태그 번호의 GET /api/v1/admin/tags/{id} 호출 시 태그의 name 이 카페 로 반환된다",
  apiDoc: 1,
  held: '보류 — API 문서에 없는 관리 경로',
  precondition: ["어드민 키 보유", "카페 태그 등록 상태"],
  params: z.object({
    관리경로: z.string().describe('태그 하나 조회 관리 API 경로 — {id} 자리에 태그 번호가 들어간다 · API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 태그 = '';
  await test.step('카페 태그 번호 조회', async () => {
    태그 = await 태그번호(request, '카페');
    await verify('준비한 대상 번호가 조회된다', 태그 === '', false, { blocker: true });
  });
  await test.step("어드민 키로 카페 태그 번호의 GET /api/v1/admin/tags/{id} 호출", async () => {
    const 응답 = await admin.get(params.관리경로.replace('{id}', 태그));
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("태그의 name 이 카페 로 반환된다", 몸.name, '카페');
  });
});
