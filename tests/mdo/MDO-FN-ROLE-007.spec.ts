import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-007',
  name: '우선순위 50 · 가진 권한 하나로 역할 저장 시 새 역할이 역할 목록에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태 · 역할 추가 화면'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    우선순위: z.number().int().describe('저장할 우선순위 — 0 이상 · Admin 역할 우선순위보다 낮은 값').default(50),
    권한: z.string().describe('줄 권한 이름 — Admin 이 가진 권한').default('대시보드 보기'),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 역할추가화면(page);
  const 목록 = new 역할목록화면(page);
  let 이름 = '';

  try {
    await test.step('역할 추가 화면 진입', async () => {
      await 로그인하기(page, params.adminId, params.adminPassword);
      await 화면.열기();
      await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    });

    await test.step('우선순위 50 · 가진 권한 하나로 역할 저장', async () => {
      이름 = 고유이름('qarole');
      await 화면.채우기(이름, params.우선순위);
      await 화면.권한(params.권한).check();
      await 화면.저장();
      const 보임 = await 목록.역할링크(이름).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('새 역할이 역할 목록에 표시된다', 보임, true);
    });
  } finally {
    if (이름 !== '') {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 역할지우기(page, 이름);
    }
  }
});
