import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입요청 } from './helpers/account.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 수신함확인화면 } from './pages/auth-setup.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EMAIL-002',
  name: '이메일 칸과 [확인 링크 다시 보내기] 버튼이 노출된다',
  precondition: ['가입 직후 확인 전 계정'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 수신함확인화면(page);

  await test.step('가입 직후 확인 전 계정 로그인', async () => {
    const 계정 = await 가입요청(page);
    await 화면으로로그인(page, 계정.이메일, 계정.암호);
    await 화면.그려질때까지();
    await verify('[수신함 확인하기] 화면이 노출된다', 화면.경로(), '/auth/setup', { blocker: true });
  });

  await test.step('[링크를 못 받으셨나요?] 펼침 선택', async () => {
    await 화면.펼치기();
    const 칸 = await verify('이메일 칸이 노출된다', await 화면.이메일.isVisible(), true);
    const 버튼 = await verify('[확인 링크 다시 보내기] 버튼이 노출된다', await 화면.다시보내기.isVisible(), true);
    await verify('이메일 칸과 [확인 링크 다시 보내기] 버튼이 노출된다', 칸 && 버튼, true);
  });
});
