import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정만들기 } from './helpers/account-admin.helper.js';
import { 역할로그인 } from './helpers/account-window.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-012',
  name: '두 번째 사용자가 잠기지 않은 신규 가입 계정 [팔로우] 선택 시 버튼이 [언팔로우]로 변경된다',
  precondition: ['두 번째 사용자 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  try {
    await test.step('신규 가입 계정 만들기', async () => {
      사용자명 = (await 신규계정만들기(page, params.adminId, params.adminPassword)).사용자명;
    });

    await test.step('두 번째 사용자 로그인 후 신규 가입 계정 프로필 진입', async () => {
    await 역할로그인(page, params.user2Id, params.user2Password);
      await 화면.관계까지열기(사용자명);
      await verify('[팔로우] 버튼이 노출된다', await 화면.팔로우.isVisible(), true, { blocker: true });
    });

    await test.step('잠기지 않은 신규 가입 계정 [팔로우] 선택', async () => {
      await 화면.관계버튼누르기(화면.팔로우);
      await verify('버튼이 [언팔로우]로 변경된다', await 나타났나(화면.언팔로우), true);
    });
  } finally {
    if (사용자명) await 관계바꾸기(page, 사용자명, 'unfollow');
  }
});
