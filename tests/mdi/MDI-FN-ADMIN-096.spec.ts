import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-096',
  name: "어드민 키로 GET /api/v1/admin/trends/links/publishers 호출 시 링크 게시자 배열에 blog.joinmastodon.org 가 반환된다",
  apiDoc: 1,
  held: '보류 — API 문서에 없는 관리 경로',
  precondition: ["어드민 키 보유", "링크 게시자 blog.joinmastodon.org 검토 대기 상태"],
  params: z.object({
    관리경로: z.string().describe('링크 게시자 목록 관리 API 경로 — API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ admin, params }) => {
  await test.step("어드민 키로 GET /api/v1/admin/trends/links/publishers 호출", async () => {
    const 응답 = await admin.get(params.관리경로);
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("링크 게시자 배열에 blog.joinmastodon.org 가 반환된다", 목록.some((게시자) => 게시자.domain === 'blog.joinmastodon.org'), true);
  });
});
