import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공개글주소 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-023',
  name: "hana_photo 공개 글 주소로 GET /api/oembed 호출 시 응답에 html 이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "시드 계정 hana_photo 공개 글 1건 이상"],
  params: z.object({
    글쓴계정: z.string().min(1).describe('글 주소를 가져올 계정 이름 — 공개 글이 있는 이 서버 계정').default('hana_photo'),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글주소 = '';
  await test.step('공개 글 주소 조회', async () => {
    글주소 = await 공개글주소(request, params.글쓴계정);
    await verify('준비한 공개 글 주소가 조회된다', 글주소 === '', false, { blocker: true });
  });
  await test.step("hana_photo 공개 글 주소로 GET /api/oembed 호출", async () => {
    const 응답 = await request.get(`/api/oembed?url=${encodeURIComponent(글주소)}`);
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    await verify("응답에 html 이 반환된다", typeof 몸.html === 'string' && 몸.html !== '', true);
  });
});
