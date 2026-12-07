import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-066',
  name: "status 501자로 POST /api/v1/statuses 호출 시 응답 코드가 422 이고 error 에 \"최대 500자까지 입력할 수 있습니다\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('글 글자 수 — 501~2,000자').default(501),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 합산글 = '';
  try {
    await test.step('status 501자로 POST /api/v1/statuses 호출', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '가'.repeat(params.글자수), visibility: 'unlisted' });
      글 = 만든.id;
      const 코드 = await verify('글 작성 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "최대 500자까지 입력할 수 있습니다" 가 반환된다', String(만든.body.error ?? '').includes('최대 500자까지 입력할 수 있습니다'), true);
      await verify('응답 코드가 422 이고 error 에 "최대 500자까지 입력할 수 있습니다" 가 반환된다', 코드 && 오류, true);
    });
    await test.step('status 490자와 spoiler_text 11자로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '가'.repeat(490), spoiler_text: '나'.repeat(11), visibility: 'unlisted' });
      합산글 = 만든.id;
      await verify('합산 501자 글의 응답 코드가 422 로 반환된다', 만든.status, 422);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    await 글지우기(request, params.user1Password, 합산글);
  }
});
