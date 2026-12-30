import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 관계바꾸기, 관계읽기, 내사용자명 } from './helpers/profile-data.helper.js';
import type { Page } from '@playwright/test';
import { 개인멘션화면 } from './pages/conversations.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DM-003',
  name: '공개 범위 [개인 멘션]으로 "@qa_user2" 넣고 게시 시 두 번째 사용자 [개인 멘션] 목록에 그 글이 표시된다',
  precondition: ['두 번째 사용자가 팔로우하는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 머리 = 'MDW-FN-DM-003 개인 멘션';
  let 둘째: Page | undefined;
  let 나 = '';
  let 원래팔로우 = true;
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      나 = await 내사용자명(page);
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
      원래팔로우 = (await 관계읽기(둘째, 나)).following;
      if (!원래팔로우) await 관계바꾸기(둘째, 나, 'follow');
      await verify('두 번째 사용자가 일반 회원을 팔로우한 상태다', (await 관계읽기(둘째, 나)).following, true, { blocker: true });
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('공개 범위 [개인 멘션]으로 "@qa_user2" 넣고 게시', async () => {
      await 화면.공개범위바꾸기('개인 멘션');
      await 화면.쓰기(`@qa_user2 ${머리}`);
      글번호 = (await 화면.게시하고응답()).id;
      if (!둘째) throw new Error('두 번째 사용자 창이 없다');
      const 목록 = new 개인멘션화면(둘째);
      await 목록.열기();
      const 보임 = await 목록.대화(머리).waitFor({ timeout: 15_000 }).then(() => true, () => false);
      await verify('두 번째 사용자 [개인 멘션] 목록에 그 글이 표시된다', 보임, true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
    if (둘째) {
      if (!원래팔로우) await 관계바꾸기(둘째, 나, 'unfollow');
      await 둘째.context().close();
    }
  }
});
