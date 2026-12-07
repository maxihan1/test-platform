import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 계정글목록, 글동작 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-049',
  name: "일반 회원 토큰으로 내가 즐겨찾기한 글이 있는 상태로 GET /api/v1/favourites 호출 시 즐겨찾기 목록에 즐겨찾기한 글이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  await test.step('hana_photo 공개 글 번호 조회', async () => {
    const 글들 = await 계정글목록(request, params.user1Password, 'hana_photo');
    const 후보 = 글들.filter((g) => g.visibility === 'public' && g.reblog === null && g.favourited === false);
    const 찾은 = 후보[1] ?? 후보[0];
    글 = typeof 찾은?.id === 'string' ? 찾은.id : '';
    await verify('준비한 대상 번호가 조회된다', 글 !== '', true, { blocker: true });
  });
  try {
    await test.step('hana_photo 공개 글 즐겨찾기', async () => {
      const 준비 = await 글동작(request, params.user1Password, 글, 'favourite');
      await verify('준비 즐겨찾기 응답 코드가 200 으로 반환된다', 준비.status, 200, { blocker: true });
    });
    await test.step('일반 회원 토큰으로 내가 즐겨찾기한 글이 있는 상태로 GET /api/v1/favourites 호출', async () => {
      const 응답 = await request.get('/api/v1/favourites?limit=40', { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => null)) as unknown;
      const 있음 = Array.isArray(몸) && 몸.some((g) => (g as Record<string, unknown>).id === 글);
      await verify('즐겨찾기 목록에 즐겨찾기한 글이 반환된다', 있음, true);
    });
  } finally {
    await 글동작(request, params.user1Password, 글, 'unfavourite');
  }
});
