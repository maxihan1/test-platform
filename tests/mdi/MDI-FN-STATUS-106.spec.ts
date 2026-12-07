import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 계정번호, 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-106',
  name: "allowed_mentions[] 에 없는 계정을 멘션한 글 작성 시 응답 코드가 422 이고 unexpected_accounts 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 허용 = '';
  let 멘션대상 = '';
  let 글 = '';
  try {
    await test.step('allowed_mentions[] 에 넣을 hana_photo 계정 번호 조회', async () => {
      허용 = await 계정번호(request, 'hana_photo');
      await verify('준비한 대상 번호가 조회된다', 허용 !== '', true, { blocker: true });
      const 대상계정 = (await 내계정(request, params.user2Password)).body.acct;
      멘션대상 = typeof 대상계정 === 'string' ? 대상계정 : '';
      await verify('두 번째 사용자 계정 이름이 조회된다', 멘션대상 !== '', true, { blocker: true });
    });
    await test.step('allowed_mentions[] 에 없는 계정을 멘션한 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: `@${멘션대상} ${고유이름('mention')}`, allowed_mentions: [허용], visibility: 'direct' });
      글 = 만든.id;
      const 코드 = await verify('글 작성 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 계정들 = await verify('unexpected_accounts 가 반환된다', Array.isArray(만든.body.unexpected_accounts) && 만든.body.unexpected_accounts.length >= 1, true);
      await verify('응답 코드가 422 이고 unexpected_accounts 가 반환된다', 코드 && 계정들, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
