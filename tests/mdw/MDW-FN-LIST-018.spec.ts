import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트만들기, 리스트구성원넣기 } from './helpers/list-data.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-018',
  name: '팔로우하지 않은 hana_photo 를 리스트 구성원 추가 API 호출 시 "팔로우한 계정이어야 합니다" 문구가 응답된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 번호 = '';

  await test.step('신규 가입 계정 로그인 후 리스트 만들기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    번호 = await 리스트만들기(page, 'MDW-FN-LIST-018 리스트');
    await verify('빈 리스트가 준비된다', 번호.length > 0, true, { blocker: true });
  });

  await test.step('팔로우하지 않은 hana_photo 를 리스트 구성원 추가 API 호출', async () => {
    const 응답 = await 리스트구성원넣기(page, 번호, 'hana_photo');
    await verify('"팔로우한 계정이어야 합니다" 문구가 응답된다', 응답.글.includes('팔로우한 계정이어야 합니다'), true);
  });
});
