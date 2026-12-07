import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 요청세며하기, 화면바뀔때까지 } from './helpers/wait.helper.js';
import { 수신함확인화면 } from './pages/auth-setup.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EMAIL-001',
  name: '[수신함 확인하기] 화면 [확인 링크 다시 보내기] 버튼 선택 시 "확인 링크가 담긴 이메일이 몇 분 안에 도착할것입니다!" 문구가 노출된다',
  precondition: ['일회용 · 이메일 확인 대기 계정 로그인 상태'],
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
    await 화면.펼치기();
    await 요청세며하기(page, (주소) => 주소.pathname === '/api/v1/emails/check_confirmation', async () => {
      if (await 화면.다시보내기.isDisabled()) await page.clock.runFor(10 * 60 * 1000);
    });
    await 화면바뀔때까지(page, async () => {
      await 화면.다시보내기.click();
    });
    await 화면.제목.waitFor();
    await verify('"확인 링크가 담긴 이메일이 몇 분 안에 도착할것입니다!" 문구가 노출된다', await 화면.알림('확인 링크가 담긴 이메일이 몇 분 안에 도착할것입니다!').isVisible(), true);
  });
});
