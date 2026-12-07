import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-006',
  name: '계정 설정 새 암호 7자로 저장 시 저장되지 않고 새 암호 칸 오류가 노출된다',
  precondition: ['일회용 · 암호 변경 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    changeId: z.string().describe('일회용 · 암호 변경 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    changePassword: z.string().describe('일회용 · 암호 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    새암호길이: z.number().int().describe('새 암호 글자 수 — 1~7자').default(7),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);
  const 원래 = params.changePassword ?? '';
  const 새암호 = 'Tc1!'.padEnd(params.새암호길이, 'p');
  let 시도함 = false;

  try {
    await test.step('일회용 · 암호 변경 계정 로그인', async () => {
      await 화면으로로그인(page, params.changeId, params.changePassword);
      await 화면.열기();
      await verify('[계정 설정] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('새 암호 7자로 저장', async () => {
      await 화면.암호채우기(원래, 새암호, 새암호);
      시도함 = true;
      await 화면.저장시도();
      const 안됨 = await verify('저장되지 않는다', await 화면.알림('정상적으로 변경되었습니다!').isVisible(), false);
      const 오류 = await verify('새 암호 칸 오류가 노출된다', await 화면.칸아래오류있음(화면.새암호), true);
      await verify('저장되지 않고 새 암호 칸 오류가 노출된다', 안됨 && 오류, true);
    });
  } finally {
    if (시도함) {
      await 화면.열기();
      await 화면.암호바꾸기(새암호, 원래);
    }
  }
});
