import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 수신함확인화면 } from './pages/auth-setup.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EMAIL-002',
  name: '[수신함 확인하기] 화면 [확인 링크 다시 보내기] 버튼 선택 시 [확인 링크 다시 보내기] 버튼이 비활성화된다',
  precondition: ['일회용 · 이메일 확인 대기 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    pendId: z.string().describe('일회용 · 이메일 확인 대기 아이디').optional().meta({ secret: true, account: '일회용 · 이메일 확인 대기' }),
    pendPassword: z.string().describe('일회용 · 이메일 확인 대기 비밀번호').optional().meta({ secret: true, account: '일회용 · 이메일 확인 대기' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 수신함확인화면(page);

  await test.step('일회용 · 이메일 확인 대기 계정 로그인', async () => {
    await 화면으로로그인(page, params.pendId, params.pendPassword);
    await 화면.시계걸고열기();
    await verify('[수신함 확인하기] 화면이 노출된다', 화면.경로(), '/auth/setup', { blocker: true });
  });

  await test.step('[확인 링크 다시 보내기] 버튼 선택', async () => {
    await 화면.기다렸다다시보내기();
    await verify('[확인 링크 다시 보내기] 버튼이 비활성화된다', await 화면.다시보내기비활성(), true);
  });
});
