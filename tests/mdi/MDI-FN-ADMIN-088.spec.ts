import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 태그번호 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-088',
  name: "어드민 키로 ai 태그의 display_name 을 AI 로 PUT /api/v1/admin/tags/{id} 수정 후 되돌림 시 태그 name 이 AI 로 반환된다",
  apiDoc: 1,
  held: '보류 — API 문서에 없는 관리 경로',
  precondition: ["어드민 키 보유", "ai 태그 등록 상태"],
  params: z.object({
    관리경로: z.string().describe('태그 수정 관리 API 경로 — {id} 자리에 태그 번호가 들어간다 · API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ request, admin, params }) => {
  let 태그 = '';
  await test.step('ai 태그 번호 조회', async () => {
    태그 = await 태그번호(request, 'ai');
    await verify('준비한 대상 번호가 조회된다', 태그 === '', false, { blocker: true });
  });
  let 바꿀이름 = '';
  try {
    await test.step("어드민 키로 ai 태그의 display_name 을 AI 로 PUT /api/v1/admin/tags/{id} 수정 후 되돌림", async () => {
      바꿀이름 = 'AI';
      const 응답 = await admin.put(params.관리경로.replace('{id}', 태그), { data: { display_name: 바꿀이름 } });
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      await verify("태그 name 이 AI 로 반환된다", 몸.name, 바꿀이름);
    });
  } finally {
    if (바꿀이름 !== '') await admin.put(params.관리경로.replace('{id}', 태그), { data: { display_name: 'ai' } });
  }
});
