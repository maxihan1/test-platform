import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-008',
  name: '우선순위 100 · 가진 권한 하나로 역할 저장 시 역할이 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태 · 역할 추가 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 역할추가화면(page);
  let 이름 = '';

  try {
    await test.step('역할 추가 화면 진입', async () => {
      await 로그인하기(page, params.adminId, params.adminPassword);
      await 화면.열기();
      await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    });

    await test.step('우선순위 100 · 가진 권한 하나로 역할 저장', async () => {
      이름 = 고유이름('qarole');
      await 화면.채우기(이름, 100);
      await 화면.권한('대시보드 보기').check();
      await 화면.저장();
      const 안만듦 = await verify('역할이 만들어지지 않는다', (await 화면.틀.제목.innerText()).trim(), '역할 추가');
      const 오류보임 = await 화면.오류요약.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 오류 = await verify('오류가 노출된다', 오류보임, true);
      await verify('역할이 만들어지지 않고 오류가 노출된다', 안만듦 && 오류, true);
    });
  } finally {
      if (이름 !== '') {
        await 로그인하기(page, params.ownerId, params.ownerPassword);
        await 역할지우기(page, 이름);
      }
  }
});
