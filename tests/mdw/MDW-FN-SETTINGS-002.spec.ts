import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SETTINGS-002',
  name: '계정 설정에서 현재 암호 비우고 저장 시 "오류가 발생했습니다. 아래 1개 오류를 확인해 주십시오" 문구와 칸 오류가 노출된다',
  precondition: ['일회용 · 암호 변경 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    changeId: z.string().describe('일회용 · 암호 변경 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    changePassword: z.string().describe('일회용 · 암호 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);
  const 새암호 = 'Tc1!settings-new';
  let 로그인함 = false;

  try {
    await test.step('일회용 · 암호 변경 계정 로그인', async () => {
      await 화면으로로그인(page, params.changeId, params.changePassword);
      로그인함 = true;
      await 화면.열기();
      await verify('[계정 설정] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('계정 설정에서 현재 암호 비우고 저장', async () => {
      await 화면.암호채우기('', 새암호, 새암호);
      await 화면.저장시도();
      const 확인1 = await verify('"오류가 발생했습니다. 아래 1개 오류를 확인해 주십시오" 문구가 노출된다', await 화면.문구('오류가 발생했습니다. 아래 1개 오류를 확인해 주십시오').isVisible(), true);
      const 확인2 = await verify('현재 암호 칸 오류가 노출된다', await 화면.칸아래오류있음(화면.현재암호), true);
      await verify('"오류가 발생했습니다. 아래 1개 오류를 확인해 주십시오" 문구와 칸 오류가 노출된다', 확인1 && 확인2, true);
    });
  } finally {
    if (로그인함 && params.changePassword) {
      await 화면.열기();
      await 화면.암호채우기(새암호, params.changePassword, params.changePassword);
      await 화면.저장시도();
    }
  }
});
