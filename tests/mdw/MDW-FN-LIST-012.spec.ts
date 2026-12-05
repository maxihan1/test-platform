import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트만들기 } from './helpers/list-data.helper.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-012',
  name: '구성원 글이 없는 리스트 진입 시 "리스트에 아직 아무것도 없습니다." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);
  let 번호 = '';

  await test.step('신규 가입 계정 로그인 후 빈 리스트 만들기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    번호 = await 리스트만들기(page, 'MDW-FN-LIST-012 빈 리스트');
    await verify('빈 리스트가 만들어진다', 번호.length > 0, true, { blocker: true });
  });

  await test.step('구성원 글이 없는 리스트 진입', async () => {
    await 리스트.열기(번호);
    await verify('"리스트에 아직 아무것도 없습니다." 문구가 노출된다', await 리스트.빈안내.isVisible(), true);
  });
});
