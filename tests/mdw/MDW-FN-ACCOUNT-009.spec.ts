import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-009',
  name: '계정 설정 새 암호 73자로 저장 시 새 암호 칸에 72자까지만 입력되고 [암호 다시 입력] 칸에 "암호 확인 값이 최대 암호 길이를 초과하였습니다" 오류가 노출되어 저장되지 않는다',
  precondition: ['일회용 · 암호 변경 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    changeId: z.string().describe('일회용 · 암호 변경 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    changePassword: z.string().describe('일회용 · 암호 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    새암호길이: z.number().int().describe('새 암호 글자 수 — 72자를 넘는 값').default(73),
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

    await test.step('새 암호 73자로 저장', async () => {
      시도함 = true;
      await 화면.암호채우기(원래, 새암호, 새암호);
      await 화면.저장시도();
      const 새암호길이 = await 화면.새암호.evaluate((el) => (el as HTMLInputElement).value.length);
      const 확인칸문구 = await 화면.암호확인.evaluate((el) => (el as HTMLInputElement).validationMessage);
      const 저장안됨 = !(await 화면.알림('계정 정보가 성공적으로 업데이트 되었습니다.').isVisible());
      await verify('새 암호 칸에 72자까지만 입력되고 [암호 다시 입력] 칸에 "암호 확인 값이 최대 암호 길이를 초과하였습니다" 오류가 노출되어 저장되지 않는다', 새암호길이 === 72 && 확인칸문구.includes('암호 확인 값이 최대 암호 길이를 초과하였습니다') && 저장안됨, true);
    });
  } finally {
    if (시도함) {
      await 화면.열기();
      await 화면.암호채우기(새암호.slice(0, 72), 원래, 원래);
      await 화면.저장시도();
    }
  }
});
