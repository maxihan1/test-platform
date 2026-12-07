import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입요청 } from './helpers/account.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 수신함확인화면 } from './pages/auth-setup.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EMAIL-001',
  name: '"기다리고 있겠습니다." 문구가 노출된다',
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

  await test.step('[수신함 확인하기] 화면 진입', async () => {
    await 화면.열기();
    await verify('"기다리고 있겠습니다." 문구가 노출된다', await 화면.문구('로 보낸 링크를 클릭해 마스토돈을 시작하세요. 기다리고 있겠습니다.').isVisible(), true);
  });
});
