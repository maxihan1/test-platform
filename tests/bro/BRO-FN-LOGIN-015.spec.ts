import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 대시보드화면 } from './pages/dashboard.page.js';
import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-015',
  name: '로그아웃 확인 창 [확인] 선택 시 /login 로그인 화면으로 이동하고 anyrpg_ops 쿠키가 삭제된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그아웃 확인 창 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그인 = new 로그인화면(page);
  const 대시보드 = new 대시보드화면(page);
  await test.step('로그인 화면에서 운영자 로그인 후 [로그아웃] 버튼 선택', async () => {
    await 로그인.로그인하고떠날때까지(params.loginId ?? '', params.password ?? '');
    await 대시보드.그려질때까지();
    await 대시보드.로그아웃창열기();
    await verify('"로그아웃 하시겠습니까?" 확인 창이 노출된다', await 대시보드.창본문글(), '로그아웃 하시겠습니까?', { blocker: true });
  });
  await test.step('[확인] 선택', async () => {
    const 이동 = await verify('/login 로그인 화면으로 이동한다', await 대시보드.로그아웃확인누르기(), '/login');
    const 삭제 = await verify('anyrpg_ops 쿠키가 삭제된다', (await 로그인.운영자쿠키()) === undefined, true);
    await verify('/login 로그인 화면으로 이동하고 anyrpg_ops 쿠키가 삭제된다', 이동 && 삭제, true);
  });
});
