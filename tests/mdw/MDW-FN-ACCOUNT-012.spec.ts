import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-012',
  name: '계정 설정 새 이메일 입력 후 저장 시 "새 이메일 주소에 대한 확인이 필요합니다" 문구가 노출되고 이메일 칸에 기존 이메일이 유지된다',
  precondition: ['일회용 · 이메일 변경 계정 로그인 상태'],
  params: z.object({
    mailId: z.string().describe('일회용 · 이메일 변경 아이디').optional().meta({ secret: true, account: '일회용 · 이메일 변경' }),
    mailPassword: z.string().describe('일회용 · 이메일 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 이메일 변경' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);
  const 원래 = params.mailId ?? '';
  let 바꿈 = false;

  try {
    await test.step('일회용 · 이메일 변경 계정 로그인', async () => {
      await 화면으로로그인(page, params.mailId, params.mailPassword);
      await 화면.열기();
      await verify('[계정 설정] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('새 이메일 입력 후 저장', async () => {
      await 화면.이메일바꾸기(`${가입이름('tc_mail')}@maxihan.com`, params.mailPassword ?? '');
      바꿈 = true;
      const 문구 = await verify('"새 이메일 주소에 대한 확인이 필요합니다" 문구가 노출된다', await 화면.알림('새 이메일 주소에 대한 확인이 필요합니다').isVisible(), true);
      const 유지 = await verify('이메일 칸에 기존 이메일이 유지된다', await 화면.이메일.inputValue(), 원래);
      await verify('"새 이메일 주소에 대한 확인이 필요합니다" 문구가 노출되고 이메일 칸에 기존 이메일이 유지된다', 문구 && 유지, true);
    });
  } finally {
    if (바꿈) {
      await 화면.열기();
      await 화면.이메일바꾸기(원래, params.mailPassword ?? '');
    }
  }
});
