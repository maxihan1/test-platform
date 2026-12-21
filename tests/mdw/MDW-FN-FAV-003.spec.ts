import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { API } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-003',
  name: '일반 회원으로 그 글 좋아요 버튼 선택 시 두 번째 사용자 [알림]에 일반 회원 표시 이름으로 "님이 내 게시물을 좋아합니다" 알림이 표시된다',
  precondition: ['두 번째 사용자 공개 글'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

async function 내표시이름(page: Page): Promise<string> {
  const 나 = (await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { display_name: string; username: string };
  return 나.display_name || 나.username;
}

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-FAV-003 둘째 글';
  let 남: 다른계정글 | undefined;
  let 표시이름 = '';

  try {
    await test.step('두 번째 사용자 공개 글 게시 후 일반 회원으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.userId, params.userPassword);
      표시이름 = await 내표시이름(page);
      await 글화면.열기(남.글.url);
      await verify('두 번째 사용자 공개 글', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('일반 회원으로 그 글 좋아요 버튼 선택', async () => {
      if (!남) throw new Error('두 번째 사용자 글이 없다');
      await 글화면.좋아요누르기();
      const 알림 = new 알림화면(남.창);
      await 알림.열기();
      const 보임 = await 알림.문구(`${표시이름} 님이 내 게시물을 좋아합니다`).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('두 번째 사용자 [알림]에 일반 회원 표시 이름으로 "님이 내 게시물을 좋아합니다" 알림이 표시된다', 보임, true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
