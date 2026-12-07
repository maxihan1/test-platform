import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정가입화면 } from './pages/settings-registrations.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-011',
  name: '[가입이 불가능 할 때의 사용자 지정 메시지] 칸이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정가입화면(page);

  await test.step('서버 설정 가입 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    await verify('[가입이 불가능 할 때의 사용자 지정 메시지] 칸이 노출된다', await 화면.불가메시지칸.isVisible(), true);
  });
});
