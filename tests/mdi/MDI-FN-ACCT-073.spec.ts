import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-073',
  name: "내 계정 번호로 POST /api/v1/accounts/{id}/follow 호출 시 응답 코드가 403 이고 error 가 \"본인의 계정을 팔로우할 수는 없습니다\" 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 나 = '';
  await test.step('내 계정 번호 조회', async () => {
    나 = (await 내계정(request, 토큰)).id;
    await verify('내 계정 번호가 조회된다', 나 !== '', true, { blocker: true });
  });
  await test.step("내 계정 번호로 POST /api/v1/accounts/{id}/follow 호출", async () => {
    const 관계 = await 관계바꾸기(request, 토큰, 나, 'follow');
    const 코드 = await verify('내 계정 팔로우 응답 코드가 403 으로 반환된다', 관계.status, 403);
    const 오류 = await verify('error 가 "본인의 계정을 팔로우할 수는 없습니다" 로 반환된다', 관계.body.error, '본인의 계정을 팔로우할 수는 없습니다');
    await verify("응답 코드가 403 이고 error 가 \"본인의 계정을 팔로우할 수는 없습니다\" 로 반환된다", 코드 && 오류, true);
  });
});
