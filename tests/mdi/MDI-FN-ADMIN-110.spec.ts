import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-110',
  name: "어드민 키로 blog.joinmastodon.org 게시자에 POST /api/v1/admin/trends/links/publishers/{id}/approve 호출 시 게시자 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  held: '보류 — API 문서에 없는 관리 경로',
  precondition: ["어드민 키 보유", "링크 게시자 blog.joinmastodon.org 검토 대기 상태"],
  params: z.object({
    게시자목록경로: z.string().describe('링크 게시자 목록 관리 API 경로 — API 문서에 없어 사람이 확인해 채운다'),
    관리경로: z.string().describe('링크 게시자 승인 관리 API 경로 — {id} 자리에 게시자 번호가 들어간다 · API 문서에 없어 사람이 확인해 채운다'),
  }),
  expected: null,
});

test(spec, async ({ admin, params }) => {
  let 게시자 = '';
  await test.step('blog.joinmastodon.org 게시자 번호 조회', async () => {
    const 목록응답 = await admin.get(params.게시자목록경로);
    const 목록 = (await 목록응답.json()) as Array<Record<string, unknown>>;
    const 찾은 = 목록.find((항목) => 항목.domain === 'blog.joinmastodon.org');
    게시자 = 찾은?.id === undefined ? '' : String(찾은.id);
    await verify('준비한 대상 번호가 조회된다', 게시자 === '', false, { blocker: true });
  });
  await test.step("어드민 키로 blog.joinmastodon.org 게시자에 POST /api/v1/admin/trends/links/publishers/{id}/approve 호출", async () => {
    const 응답 = await admin.post(params.관리경로.replace('{id}', 게시자));
    await verify("게시자 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
