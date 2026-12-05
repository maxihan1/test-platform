import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-005',
  name: 'mute_jang 뮤트 후 [홈] 진입 시 [홈]에 mute_jang 글이 표시되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  try {
    await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await verify('mute_jang 계정이 있다', (await 계정번호(page, 'mute_jang')).length > 0, true, { blocker: true });
    });

    await test.step('mute_jang 뮤트 후 [홈] 진입', async () => {
      await 관계바꾸기(page, 'mute_jang', 'mute');
      await 홈.열기();
      await 홈.목록그려질때까지();
      await verify('[홈]에 mute_jang 글이 표시되지 않는다', await 홈.글들.글('@mute_jang').상자.isVisible(), false);
    });
  } finally {
    await 관계바꾸기(page, 'mute_jang', 'unmute');
  }
});
