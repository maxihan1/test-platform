import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';
import { 수신함확인화면 } from './pages/auth-setup.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-006',
  name: '[로그인] 화면 이메일 · 암호 입력 후 [로그인] 버튼 선택 시 오류 문구 없이 /auth/setup 화면으로 이동한다',
  precondition: ['일회용 · 이메일 확인 대기 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    pendId: z.string().describe('일회용 · 이메일 확인 대기 아이디').optional().meta({ secret: true, account: '일회용 · 이메일 확인 대기' }),
    pendPassword: z.string().describe('일회용 · 이메일 확인 대기 비밀번호').optional().meta({ secret: true, account: '일회용 · 이메일 확인 대기' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  const 수신함 = new 수신함확인화면(page);

  await test.step('[로그인] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
  });

  await test.step('이메일 · 암호 입력 후 [로그인] 버튼 선택', async () => {
    await 화면.로그인하고결과기다리기(params.pendId, params.pendPassword);
    const 떴다 = await 수신함.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 오류없음 = await verify('오류 문구가 노출되지 않는다', await 화면.문구('올바르지 않은 이메일 주소 혹은 암호입니다.').isVisible(), false);
    const 이동 = await verify('/auth/setup 화면으로 이동한다', 떴다 && 수신함.경로() === '/auth/setup', true);
    await verify('오류 문구 없이 /auth/setup 화면으로 이동한다', 오류없음 && 이동, true);
  });
});
