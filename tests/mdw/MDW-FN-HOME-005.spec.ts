import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { API, 글올리기, 글지우기 } from './helpers/api.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-005',
  name: '[홈] 화면 진입 시 팔로우하지 않은 두 번째 사용자의 그 해시태그 공개 글이 표시된다',
  precondition: ['해시태그를 팔로우한 신규 가입 계정 로그인 상태', '두 번째 사용자가 게시한 그 해시태그 공개 글 1건'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 태그 = `mdwhome${Date.now().toString(36)}`;
  let 둘째: Page | undefined;
  let 글번호 = '';

  try {
    await test.step('신규 가입 계정으로 해시태그 팔로우 후 두 번째 사용자가 그 해시태그 공개 글 게시', async () => {
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      const 팔로우 = (await API(page, 'POST', `/api/v1/tags/${태그}/follow`)) as { following: boolean };
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
      글번호 = (await 글올리기(둘째, `MDW-FN-HOME-005 #${태그}`)).id;
      await verify('해시태그를 팔로우한 상태다', 팔로우.following, true, { blocker: true });
    });

    await test.step('[홈] 화면 진입', async () => {
      await 홈.열기();
      const 보임 = await 홈.글들.글(태그).답장.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('팔로우하지 않은 두 번째 사용자의 그 해시태그 공개 글이 표시된다', 보임, true);
    });
  } finally {
    if (둘째) {
      if (글번호) await 글지우기(둘째, 글번호);
      await 둘째.context().close();
    }
  }
});
