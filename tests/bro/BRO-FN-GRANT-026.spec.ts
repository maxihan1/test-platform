import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-026',
  name: '지급 · 회수 화면 /grants?to=99999999 주소 진입 시 오류 안내 없이 받는 캐릭터 칩이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('/grants?to=99999999 주소 진입', async () => {
    await 화면.주소로열기('99999999');
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 오류 = await verify('오류 안내가 노출되지 않는다', await 화면.알림.모두.first().isVisible(), false);
    const 칩 = await verify('받는 캐릭터 칩이 노출되지 않는다', await 화면.칩들.count(), 0);
    await verify('오류 안내 없이 받는 캐릭터 칩이 노출되지 않는다', 오류 && 칩, true);
  });
});
