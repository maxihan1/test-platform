import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 프로필값바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-033',
  name: '일반 회원으로 qa_user2 팔로워 목록 진입 시 "이 사용자는 이 정보를 사용할 수 없도록 설정했습니다" 문구가 노출된다',
  precondition: ['두 번째 사용자가 팔로워와 팔로잉 보여주기를 끈 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 팔로워목록화면(page);
  let 둘째: Awaited<ReturnType<typeof 다른계정새창>> | undefined;

  try {
    await test.step('두 번째 사용자가 팔로워와 팔로잉 보여주기 끄기', async () => {
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      const 바뀐 = await 프로필값바꾸기(둘째, { hide_collections: true });
      await verify('팔로워와 팔로잉 보여주기가 꺼진다', 바뀐.hide_collections, true, { blocker: true });
    });

    await test.step('일반 회원으로 qa_user2 팔로워 목록 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 목록.팔로워열기('qa_user2');
      await verify('"이 사용자는 이 정보를 사용할 수 없도록 설정했습니다" 문구가 노출된다', await 나타났나(목록.숨김안내), true);
    });
  } finally {
    if (둘째) {
      await 프로필값바꾸기(둘째, { hide_collections: false });
      await 둘째.context().close();
    }
  }
});
