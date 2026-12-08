import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 입력창 } from './components/modal.component.js';
import { 기록화면 } from './pages/logs.page.js';
import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-019',
  name: '기록 화면 로그아웃 후 다시 로그인해 기록 화면 진입 시 로그아웃 줄이 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  const 로그인 = new 로그인화면(page);
  const 확인창 = new 입력창(page);
  const 아이디 = params.loginId ?? '';
  await test.step('운영자 로그인 후 기록 화면 진입', async () => {
    await 로그인.로그인하고떠날때까지(아이디, params.password ?? '');
    await 화면.열기();
    await verify('[로그아웃] 버튼이 노출된다', await 화면.머리.로그아웃버튼.isVisible(), true, { blocker: true });
  });
  await test.step('로그아웃 후 다시 로그인해 기록 화면 진입', async () => {
    await 화면.머리.로그아웃버튼.click();
    await 확인창.버튼('확인').click();
    await 로그인.아이디칸.waitFor();
    await 로그인.입력(아이디, params.password ?? '');
    await 로그인.로그인누르기();
    await 화면.머리.로그아웃버튼.waitFor();
    await 화면.조건열기({ f: 'AUTH' });
    await verify('로그아웃 줄이 표시되지 않는다', (await 화면.열글('작업')).filter((t) => t !== 'LOGIN').join(', '), '');
  });
});
