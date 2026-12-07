import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-018',
  name: '[저장] 선택 후 뒤로 가기 시 입력한 이름의 역할이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 역할 추가 화면 · 신규 이름 입력'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    역할수: z.number().describe('입력한 이름의 역할 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할추가화면(page);
  const 목록 = new 역할목록화면(page);
  const 이름 = 고유이름('qarole');

  try {
    await test.step('역할 추가 화면에 신규 이름 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await 화면.채우기(이름);
      await verify('[이름] 칸에 신규 이름이 입력된다', await 화면.이름칸.inputValue(), 이름, { blocker: true });
    });

    await test.step('[저장] 선택 후 뒤로 가기', async () => {
      await 화면.저장후뒤로가기();
      await 목록.열기();
      await verify('입력한 이름의 역할이 두 번 처리되지 않고 1건만 남는다', await 목록.역할링크(이름).count(), expected.역할수);
    });
  } finally {
    await 역할지우기(page, 이름);
  }
});
