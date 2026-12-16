import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-DASH-003',
  name: '"시각은 이 브라우저 시간대로 보입니다. 게임 서버가 읽는 공지 · 점검 상태는 /api/serverstatus 와 같습니다." 안내가 노출된다',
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
    await verify('"시각은 이 브라우저 시간대로 보입니다. 게임 서버가 읽는 공지 · 점검 상태는 /api/serverstatus 와 같습니다." 안내가 노출된다', await 화면.안내전문.isVisible(), true);
  });
});
