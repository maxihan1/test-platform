import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-004',
  name: '[우선순위]에 200 입력 후 저장 시 "당신의 현재 역할보다 높을 수 없습니다" 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태 · 역할 추가 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    우선순위: z.number().int().describe('저장할 우선순위 — Admin 역할 우선순위보다 높은 값 · 999 이하').default(200),
  }),
  expected: z.object({
    오류문구: z.string().describe('우선순위 오류 문구').default('당신의 현재 역할보다 높을 수 없습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할추가화면(page);
  let 이름 = '';

  try {
    await test.step('역할 추가 화면 진입', async () => {
      await 로그인하기(page, params.adminId, params.adminPassword);
      await 화면.열기();
      await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    });

    await test.step('[우선순위]에 200 입력 후 저장', async () => {
      이름 = 고유이름('qarole');
      await 화면.채우기(이름, params.우선순위);
      await 화면.저장();
      const 오류보임 = await 화면.글자(expected.오류문구).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"당신의 현재 역할보다 높을 수 없습니다" 오류가 노출된다', 오류보임, true);
    });
  } finally {
      if (이름 !== '') {
        await 로그인하기(page, params.ownerId, params.ownerPassword);
        await 역할지우기(page, 이름);
      }
  }
});
