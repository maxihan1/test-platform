import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 캐릭터수합 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-DASH-002',
  name: '대시보드 진입 시 [캐릭터] 카드 숫자가 유저마다 캐릭터 수의 합과 같게 표시된다',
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
  await test.step('유저 목록의 캐릭터 수 합 확인 후 대시보드 진입', async () => {
    const 합 = await 캐릭터수합(page);
    await 화면.열기();
    await verify('[캐릭터] 카드가 노출된다', await 화면.카드('캐릭터').isVisible(), true, { blocker: true });
    await verify('[캐릭터] 카드 숫자가 유저마다 캐릭터 수의 합과 같게 표시된다', await 화면.숫자읽기('캐릭터'), 합);
  });
});
