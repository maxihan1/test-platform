import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 글올리기, 글지우기, 내글지우기, 표식 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 공개피드에나올때까지 } from './helpers/post-find.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-006',
  name: '두 번째 사용자 공개 글 게시 시 [실시간 피드]에 새 글이 다시 불러오기 전까지 표시되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 실시간피드화면(page);
  const 머리 = 'MDW-FN-LIVE-006 새 글';
  let 창: Page | undefined;
  let 글번호 = '';
  let 내용 = '';

  try {
    await test.step('[실시간 피드] 화면 진입', async () => {
      await 한국어화면(page);
      await 화면.열기();
      await verify('[실시간 피드] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 공개 글 게시', async () => {
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      await 내글지우기(창, 머리);
      내용 = 표식(머리);
      글번호 = (await 글올리기(창, 내용)).id;
      await 공개피드에나올때까지(page, 글번호, 15);
      await verify('[실시간 피드]에 새 글이 다시 불러오기 전까지 표시되지 않는다', await 화면.새글(내용).isVisible(), false);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
  }
});
