import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호 } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-043',
  name: "comment 를 담아 POST /api/v1/accounts/{id}/note 호출 시 관계의 note 가 보낸 메모로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  const 메모 = 'qa 개인 메모 확인';
  let 계정 = '';
  try {
    await test.step('qa_feat_14 계정 번호 조회', async () => {
      계정 = await 계정번호(request, 'qa_feat_14');
      await verify('qa_feat_14 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
    });
    await test.step("comment 를 담아 POST /api/v1/accounts/{id}/note 호출", async () => {
      const 관계 = await 관계바꾸기(request, 토큰, 계정, 'note', { comment: 메모 });
      await verify("관계의 note 가 보낸 메모로 반환된다", 관계.body.note, 메모);
    });
  } finally {
    if (계정 !== '') await 관계바꾸기(request, 토큰, 계정, 'note', { comment: '' });
  }
});
