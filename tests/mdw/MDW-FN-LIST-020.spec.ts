import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트만들기, 리스트구성원넣기 } from './helpers/list-data.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-020',
  name: 'yuna_locked 를 넣은 리스트 진입 시 yuna_locked 글이 표시되지 않는다',
  precondition: ['yuna_locked 에 팔로우 요청한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);
  let 번호 = '';

  await test.step('신규 가입 계정 로그인 후 yuna_locked 팔로우 요청과 리스트 추가', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'yuna_locked', 'follow');
    번호 = await 리스트만들기(page, 'MDW-FN-LIST-020 리스트');
    const 응답 = await 리스트구성원넣기(page, 번호, 'yuna_locked');
    await verify('yuna_locked 를 리스트에 넣는다', 응답.상태, 200, { blocker: true });
  });

  await test.step('yuna_locked 를 넣은 리스트 진입', async () => {
    await 리스트.열기(번호);
    await verify('yuna_locked 글이 표시되지 않는다', await 리스트.글들.글('@yuna_locked').상자.isVisible(), false);
  });
});
