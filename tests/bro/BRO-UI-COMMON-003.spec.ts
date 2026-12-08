import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-COMMON-003',
  name: '왼쪽 메뉴 [대시보드] · [유저 · 제재] · [지급 · 회수] · [공지] · [점검] · [기록] 6개가 노출되고 [대시보드]에 현재 메뉴 표시가 붙는다',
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
    const 메뉴 = await verify('왼쪽 메뉴가 [대시보드] · [유저 · 제재] · [지급 · 회수] · [공지] · [점검] · [기록] 순서로 6개 노출된다', await 화면.메뉴이름들(), '대시보드, 유저 · 제재, 지급 · 회수, 공지, 점검, 기록');
    const 현재 = await verify('현재 메뉴 표시가 [대시보드]에 표시된다', await 화면.현재메뉴이름(), '대시보드');
    await verify('왼쪽 메뉴 [대시보드] · [유저 · 제재] · [지급 · 회수] · [공지] · [점검] · [기록] 6개가 노출되고 [대시보드]에 현재 메뉴 표시가 붙는다', 메뉴 && 현재, true);
  });
});
