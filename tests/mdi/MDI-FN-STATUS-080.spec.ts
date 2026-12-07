import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 계정글목록 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-080',
  name: "멘션 없이 hana_photo 공개 글을 visibility=direct 로 인용 시 인용 글이 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 대상 = '';
  let 글 = '';
  try {
    await test.step('hana_photo 공개 글 번호 조회', async () => {
      const 글들 = await 계정글목록(request, undefined, 'hana_photo');
      const 찾은 = 글들.find((g) => g.visibility === 'public' && g.reblog === null);
      대상 = typeof 찾은?.id === 'string' ? 찾은.id : '';
      await verify('준비한 대상 번호가 조회된다', 대상 !== '', true, { blocker: true });
    });
    await test.step('멘션 없이 hana_photo 공개 글을 visibility=direct 로 인용', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('direct'), quoted_status_id: 대상, visibility: 'direct' });
      글 = 만든.id;
      await verify('인용 글이 만들어지지 않는다', 글 === '', true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
