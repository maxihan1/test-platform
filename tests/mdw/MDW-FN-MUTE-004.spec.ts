import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-004',
  name: '서로 팔로우한 qa_user2 차단 시 내 팔로워 · 팔로잉 목록에 qa_user2 가 표시되지 않는다',
  precondition: ['두 번째 사용자와 서로 팔로우한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  const 목록 = new 팔로워목록화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 로그인 후 두 번째 사용자와 서로 팔로우', async () => {
    사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    await 관계바꾸기(page, 'qa_user2', 'follow');
    const 둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
    try {
      await 관계바꾸기(둘째, 사용자명, 'follow');
    } finally {
      await 둘째.context().close();
    }
  });

  await test.step('두 번째 사용자와 서로 팔로우 확인', async () => {
    await 화면.관계까지열기('qa_user2');
    await verify('qa_user2 프로필에 "나를 팔로우" 배지가 노출된다', await 나타났나(화면.배지('나를 팔로우')), true, { blocker: true });
  });

  await test.step('qa_user2 차단', async () => {
    await 화면.메뉴로확인창열기('계정 차단');
    await 화면.관계버튼누르기(화면.뜬창.버튼(/^차단$/));
    await 목록.팔로워열기(사용자명);
    const 팔로워 = await verify('내 팔로워 목록에 qa_user2 가 표시되지 않는다', await 목록.카드('qa_user2').isVisible(), false);
    await 목록.팔로잉열기(사용자명);
    const 팔로잉 = await verify('내 팔로잉 목록에 qa_user2 가 표시되지 않는다', await 목록.카드('qa_user2').isVisible(), false);
    await verify('내 팔로워 · 팔로잉 목록에 qa_user2 가 표시되지 않는다', 팔로워 && 팔로잉, true);
  });
});
