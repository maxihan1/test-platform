import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트만들기 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트구성원화면 } from './pages/list-members.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-019',
  name: '나 자신을 리스트 구성원으로 추가 시 리스트 구성원에 내 계정이 표시된다',
  precondition: ['리스트가 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 구성원 = new 리스트구성원화면(page);
  let 번호 = '';
  let 사용자명 = '';

  await test.step('신규 가입 계정 로그인 후 리스트 만들기', async () => {
    사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    번호 = await 리스트만들기(page, 'MDW-FN-LIST-019 리스트');
    await 구성원.열기(번호);
    await verify('리스트 구성원 관리 화면이 노출된다', await 구성원.검색칸.isVisible(), true, { blocker: true });
  });

  await test.step('나 자신을 리스트 구성원으로 추가', async () => {
    await 구성원.검색(사용자명, 사용자명);
    await 구성원.추가누르기(사용자명);
    await 구성원.열기(번호);
    await verify('리스트 구성원에 내 계정이 표시된다', await 나타났나(구성원.구성원(사용자명)), true);
  });
});
