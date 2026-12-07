import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 시드글번호들 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-007',
  name: "id[]= 20개로 GET /api/v1/statuses 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    글수: z.number().int().describe('조회할 글 번호 수 — 1~20개').default(20),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 번호들: string[] = [];
  await test.step('시드 글 번호 조회', async () => {
    번호들 = await 시드글번호들(request, params.글수);
    await verify('준비한 글 번호 수가 입력값과 일치한다', 번호들.length, params.글수, { blocker: true });
  });
  await test.step('id[]= 20개로 GET /api/v1/statuses 호출', async () => {
    const 응답 = await request.get(`/api/v1/statuses?${번호들.map((n) => `id[]=${n}`).join('&')}`);
    await verify('응답 코드가 200 으로 반환된다', 응답.status(), 200);
  });
});
