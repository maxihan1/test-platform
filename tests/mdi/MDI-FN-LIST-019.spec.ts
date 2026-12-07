import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 고유이름, 관계조회, 리스트만들기, 리스트지우기, 인증머리 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-019',
  name: '팔로우하지 않은 계정을 POST /api/v1/lists/{id}/accounts 로 추가 시 응답 코드가 422 이고 error 에 "팔로우한 계정이어야 합니다" 가 반환된다',
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  let 계정 = '';
  try {
    await test.step("내 리스트와 팔로우하지 않은 계정 준비", async () => {
      번호 = (await 리스트만들기(request, params.user1Password, { title: 고유이름('list') })).id;
      계정 = await 계정번호(request, 'troll_kim');
      const 관계 = await 관계조회(request, params.user1Password, 계정);
      await verify('내 리스트와 팔로우하지 않은 계정이 준비된다', 번호 !== '' && 관계.body.following === false, true, { blocker: true });
    });
    await test.step("팔로우하지 않은 계정을 POST /api/v1/lists/{id}/accounts 로 추가", async () => {
      const 받은 = await 응답읽기(await request.post(`/api/v1/lists/${번호}/accounts`, { headers: 인증머리(params.user1Password), data: { account_ids: [계정] } }));
      const 코드 = await verify('상태 코드가 422 로 반환된다', 받은.status, 422);
      const 오류 = await verify('error 에 "팔로우한 계정이어야 합니다" 가 포함된다', String(받은.body.error ?? '').includes('팔로우한 계정이어야 합니다'), true);
      await verify('응답 코드가 422 이고 error 에 "팔로우한 계정이어야 합니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
