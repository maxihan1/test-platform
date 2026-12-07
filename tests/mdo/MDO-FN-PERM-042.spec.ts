import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-042',
  name: '대시보드 화면 진입 시 Moderator 사이드바에 [서버 설정] · [역할] · [웹훅] 메뉴가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    const 숨김1 = await verify('[서버 설정] 메뉴가 노출되지 않는다', await 화면.사이드바메뉴보임('서버 설정'), false);
    const 숨김2 = await verify('[역할] 메뉴가 노출되지 않는다', await 화면.사이드바메뉴보임('역할'), false);
    const 숨김3 = await verify('[웹훅] 메뉴가 노출되지 않는다', await 화면.사이드바메뉴보임('웹훅'), false);
    await verify('Moderator 사이드바에 [서버 설정] · [역할] · [웹훅] 메뉴가 노출되지 않는다', 숨김1 && 숨김2 && 숨김3, true);
  });
});
