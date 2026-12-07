import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 뮤트목록화면 } from './pages/mutes.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-006',
  name: 'mute_jang 을 [6 시간] 기간으로 뮤트 시 뮤트 목록 mute_jang 줄에 남은 기간이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  const 뮤트 = new 뮤트목록화면(page);

  try {
    await test.step('일반 회원 로그인 후 mute_jang 뮤트 창 열기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 관계바꾸기(page, 'mute_jang', 'unmute');
      await 화면.관계까지열기('mute_jang');
      await 화면.메뉴로확인창열기('계정 뮤트');
      await verify('"사용자를 뮤트할까요?" 창이 노출된다', await 나타났나(화면.뜬창.글('사용자를 뮤트할까요?')), true, { blocker: true });
    });

    await test.step('mute_jang 을 [6 시간] 기간으로 뮤트', async () => {
      await 화면.뮤트옵션보기();
      await 화면.뮤트기간선택('6 시간');
      await 화면.관계버튼누르기(화면.뜬창.버튼(/^뮤트$/));
      await 뮤트.열기();
      await verify('뮤트 목록 mute_jang 줄에 남은 기간이 표시된다', await 나타났나(뮤트.남은기간('mute_jang')), true);
    });
  } finally {
    await 관계바꾸기(page, 'mute_jang', 'unmute');
  }
});
