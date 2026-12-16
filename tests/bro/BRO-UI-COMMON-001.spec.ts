import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-COMMON-001',
  name: '헤더에 [Boss Room] 로고 · "게임 운영" · 운영자 이름 · [로그아웃] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('[대시보드] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 로고 = await verify('헤더에 [Boss Room] 로고가 노출된다', await 화면.머리.로고.isVisible(), true);
    const 게임운영 = await verify('헤더에 "게임 운영" 글이 노출된다', await 화면.머리.게임운영.isVisible(), true);
    const 이름 = await verify('헤더에 운영자 이름이 "<표시 이름> (<아이디>)" 형태로 노출된다', (await 화면.운영자이름읽기()).trim().endsWith(`(${params.loginId ?? ''})`), true);
    const 로그아웃 = await verify('헤더에 [로그아웃] 버튼이 노출된다', await 화면.머리.로그아웃버튼.isVisible(), true);
    await verify('헤더에 [Boss Room] 로고 · "게임 운영" · 운영자 이름 · [로그아웃] 버튼이 노출된다', 로고 && 게임운영 && 이름 && 로그아웃, true);
  });
});
