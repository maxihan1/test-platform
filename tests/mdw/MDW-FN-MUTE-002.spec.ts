import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-002',
  name: 'mute_jang 뮤트 창 [뮤트] 선택 시 mute_jang 프로필에 "뮤트함" 배지가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  try {
    await test.step('일반 회원 로그인 후 mute_jang 뮤트 창 열기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 관계바꾸기(page, 'mute_jang', 'unmute');
      await 화면.관계까지열기('mute_jang');
      await 화면.메뉴로확인창열기('계정 뮤트');
      await verify('[뮤트] 버튼이 노출된다', await 나타났나(화면.뜬창.버튼(/^뮤트$/)), true, { blocker: true });
    });

    await test.step('mute_jang 뮤트 창 [뮤트] 선택', async () => {
      await 화면.관계버튼누르기(화면.뜬창.버튼(/^뮤트$/));
      await verify('mute_jang 프로필에 "뮤트함" 배지가 노출된다', await 나타났나(화면.배지('뮤트함')), true);
    });
  } finally {
    await 관계바꾸기(page, 'mute_jang', 'unmute');
  }
});
