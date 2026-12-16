import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

async function 저장누르고제출됐나(page: Page, 화면: 계정설정화면): Promise<boolean> {
  const 제출 = page
    .waitForRequest((r) => r.method() === 'POST' && r.resourceType() === 'document', { timeout: 5_000 })
    .then(() => true, () => false);
  await 화면.저장.click();
  return 제출;
}

export const spec = defineCase({
  tcId: 'MDW-FN-SETTINGS-002',
  name: '계정 설정에서 현재 암호 비우고 저장 시 저장이 제출되지 않고 현재 암호 칸이 필수 입력 오류 상태가 된다',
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
      const 제출됨 = await 저장누르고제출됐나(page, 화면);
      const 확인1 = await verify('저장이 제출되지 않는다', 제출됨, false);
      const 확인2 = await verify('현재 암호 칸이 필수 입력 오류 상태가 된다', await 화면.현재암호.evaluate((el) => (el as HTMLInputElement).validity.valueMissing), true);
      await verify('저장이 제출되지 않고 현재 암호 칸이 필수 입력 오류 상태가 된다', 확인1 && 확인2, true);
    });
  } finally {
    if (로그인함 && params.changePassword) {
      await 화면.열기();
      await 화면.암호채우기(새암호, params.changePassword, params.changePassword);
      await 화면.저장시도();
    }
  }
});
