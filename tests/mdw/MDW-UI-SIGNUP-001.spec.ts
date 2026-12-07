import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SIGNUP-001',
  name: '단계 표시줄에 "규정을 수락합니다." · "세부사항" · "이메일 확인"이 노출되고 "심사 결과"는 노출되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 가입화면(page);

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    const 규정 = await verify('"규정을 수락합니다." 단계가 노출된다', await 화면.단계('규정을 수락합니다.').isVisible(), true);
    const 세부 = await verify('"세부사항" 단계가 노출된다', await 화면.단계('세부사항').isVisible(), true);
    const 확인 = await verify('"이메일 확인" 단계가 노출된다', await 화면.단계('이메일 확인').isVisible(), true);
    const 심사 = await verify('"심사 결과" 단계가 노출되지 않는다', await 화면.단계('심사 결과').isVisible(), false);
    await verify('단계 표시줄에 "규정을 수락합니다." · "세부사항" · "이메일 확인"이 노출되고 "심사 결과"는 노출되지 않는다', 규정 && 세부 && 확인 && 심사, true);
  });
});
