import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 내사용자명, 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-003',
  name: 'mute_jang 뮤트 후 내 팔로잉 목록 진입 시 팔로잉 목록에 mute_jang 이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 팔로워목록화면(page);
  let 사용자명 = '';

  try {
    await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      사용자명 = await 내사용자명(page);
      await verify('mute_jang 계정이 있다', (await 계정번호(page, 'mute_jang')).length > 0, true, { blocker: true });
    });

    await test.step('mute_jang 뮤트 후 내 팔로잉 목록 진입', async () => {
      await 관계바꾸기(page, 'mute_jang', 'mute');
      await 목록.팔로잉열기(사용자명);
      await verify('팔로잉 목록에 mute_jang 이 표시된다', await 나타났나(목록.카드('mute_jang')), true);
    });
  } finally {
    await 관계바꾸기(page, 'mute_jang', 'unmute');
  }
});
