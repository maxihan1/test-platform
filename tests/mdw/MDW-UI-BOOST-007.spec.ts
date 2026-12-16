import type { Page } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API, 내번호 } from './helpers/api.helper.js';
import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-007',
  name: '메뉴에 "팔로워만 인용할 수 있는 게시물"이 노출된다',
  precondition: ['팔로워만 인용 가능한 일반 회원 글', '일반 회원을 팔로우하지 않는 두 번째 사용자 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

async function 팔로우중인가(page: Page, 계정: string): Promise<boolean> {
  const 관계 = (await API(page, 'GET', `/api/v1/accounts/relationships?id[]=${계정}`)) as { following: boolean; requested: boolean }[];
  return 관계[0]?.following === true || 관계[0]?.requested === true;
}

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-BOOST-007 팔로워만 인용';
  let 남: 다른계정글 | undefined;
  let 되돌릴계정 = '';

  try {
    await test.step('일반 회원이 팔로워만 인용 가능한 글 게시', async () => {
      남 = await 다른계정글올리기(page, params.userId, params.userPassword, 머리, 머리, { quote_approval_policy: 'followers' });
      const 작성자 = await 내번호(남.창);
      await 로그인하기(page, params.user2Id, params.user2Password);
      if (await 팔로우중인가(page, 작성자)) {
        await API(page, 'POST', `/api/v1/accounts/${작성자}/unfollow`);
        되돌릴계정 = 작성자;
      }
      const 안팔로우 = !(await 팔로우중인가(page, 작성자));
      await 화면.열기(남.글.url);
      await verify('일반 회원을 팔로우하지 않는 두 번째 사용자 화면에 일반 회원 글이 노출된다', 안팔로우 && (await 화면.문구(머리).isVisible()), true, { blocker: true });
    });

    await test.step('두 번째 사용자로 그 글 부스트 아이콘 선택', async () => {
      await 화면.부스트메뉴열기();
      await verify('메뉴에 "팔로워만 인용할 수 있는 게시물"이 노출된다', await 화면.메뉴문구('팔로워만 인용할 수 있는 게시물').isVisible(), true);
    });
  } finally {
    if (되돌릴계정) await API(page, 'POST', `/api/v1/accounts/${되돌릴계정}/follow`);
    await 다른계정정리(남);
  }
});
