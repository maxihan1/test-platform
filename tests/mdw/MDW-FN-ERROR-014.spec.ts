import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 글지우기, 내번호, type 올린글 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 인용글올리기 } from './helpers/post-data.helper.js';
import { 계정글원본 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-014',
  name: '그 인용 글 진입 시 원글 자리에 "이 계정은 mastodon.maxihan.com의 중재자에 의해 숨겨진 상태입니다."와 [그냥 보기]가 노출된다',
  precondition: ['promo_lee 글을 인용한 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 글보기화면(page);
  let 창: Page | undefined;
  let 인용글: 올린글 | undefined;

  try {
    await test.step('두 번째 사용자가 promo_lee 글을 인용한 글 게시', async () => {
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      const 원글 = String((await 계정글원본(창, 'promo_lee', () => true))['id']);
      인용글 = await 인용글올리기(창, 'MDW-FN-ERROR-014 promo_lee 글 인용', 원글);
      await verify('promo_lee 글을 인용한 글이 게시된다', 인용글.id.length > 0, true, { blocker: true });
    });

    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('그 인용 글 진입', async () => {
      if (!인용글) throw new Error('인용 글이 없다');
      await 상세.열기(인용글.url);
      const 떴다 = await 상세.문구('이 계정은 mastodon.maxihan.com의 중재자에 의해 숨겨진 상태입니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 안내 = await verify('원글 자리에 "이 계정은 mastodon.maxihan.com의 중재자에 의해 숨겨진 상태입니다."가 노출된다', 떴다, true);
      const 그냥보기 = await verify('[그냥 보기]가 노출된다', await 상세.그냥보기.isVisible(), true);
      await verify('원글 자리에 "이 계정은 mastodon.maxihan.com의 중재자에 의해 숨겨진 상태입니다."와 [그냥 보기]가 노출된다', 안내 && 그냥보기, true);
    });
  } finally {
    if (창) {
      if (인용글) await 글지우기(창, 인용글.id);
      await 창.context().close();
    }
  }
});
