import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 내계정 } from './helpers/api.helper.js';
import { 관리계정조치, 관리계정풀기 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-074',
  name: "두 번째 사용자 토큰으로 visibility=public 글 작성 시 글의 visibility 가 unlisted 로 반환된다",
  apiDoc: 1,
  precondition: ["두 번째 사용자 제한 상태"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params, admin }) => {
  let 계정 = '';
  let 글 = '';
  try {
    await test.step('두 번째 사용자 제한', async () => {
      계정 = (await 내계정(request, params.user2Password)).id;
      await verify('두 번째 사용자 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
      await verify('두 번째 사용자 제한 응답 코드가 200 으로 반환된다', await 관리계정조치(admin, 계정, 'silence'), 200, { blocker: true });
    });
    await test.step('두 번째 사용자 토큰으로 visibility=public 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user2Password, { status: 고유이름('silenced'), visibility: 'public' });
      글 = 만든.id;
      await verify('글의 visibility 가 unlisted 로 반환된다', 만든.body.visibility, 'unlisted');
    });
  } finally {
    await 글지우기(request, params.user2Password, 글);
    await 관리계정풀기(admin, 계정, 'unsilence');
  }
});
