import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-022',
  name: '[새 공지] 창 × · 바깥 영역 선택 · Esc · [닫기] 버튼으로 차례로 닫기 시 [새 공지] 창이 매번 닫힌다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('공지 화면 [새 공지] 창 진입', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await verify('[새 공지] 창이 노출된다', await 화면.창.제목이('새 공지').isVisible(), true, { blocker: true });
  });
  await test.step('× · 바깥 영역 선택 · Esc · [닫기] 버튼으로 차례로 닫기', async () => {
    await 화면.창.닫기x.click();
    const x = await verify('[새 공지] 창이 × 로 닫힌다', await 화면.창닫힘(), true);
    await 화면.새공지열기();
    await 화면.바깥누르기();
    const 바깥 = await verify('[새 공지] 창이 바깥 영역 선택으로 닫힌다', await 화면.창닫힘(), true);
    await 화면.새공지열기();
    await 화면.Esc누르기();
    const esc = await verify('[새 공지] 창이 Esc 로 닫힌다', await 화면.창닫힘(), true);
    await 화면.새공지열기();
    await 화면.창.버튼('닫기').click();
    const 닫기 = await verify('[새 공지] 창이 [닫기] 버튼으로 닫힌다', await 화면.창닫힘(), true);
    await verify('[새 공지] 창이 매번 닫힌다', x && 바깥 && esc && 닫기, true);
  });
});
