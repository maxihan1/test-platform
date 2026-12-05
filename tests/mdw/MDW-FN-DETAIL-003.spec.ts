import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 글올리기상세, 부스트취소, 부스트하기 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import type { Page } from '@playwright/test';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-003',
  name: '글 상세 화면 진입 시 "1 부스트"와 "1 인용"이 따로 표시된다',
  precondition: ['부스트 1 · 인용 1인 글'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DETAIL-003 반응 글';
  let 글: 올린글 | undefined;
  let 둘째: Page | undefined;
  let 인용번호 = '';

  try {
    await test.step('두 번째 사용자가 내 글을 부스트하고 인용', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
      await 부스트하기(둘째, 글.id);
      인용번호 = (await 글올리기상세(둘째, { status: 'MDW-FN-DETAIL-003 인용', quoted_status_id: 글.id })).id;
      await verify('두 번째 사용자 인용 글이 게시된다', 인용번호 !== '', true, { blocker: true });
    });

    await test.step('글 상세 화면 진입', async () => {
      if (!글) throw new Error('게시한 글이 없다');
      await 화면.열기(글.url);
      const 부스트 = await verify('"1 부스트"가 표시된다', await 화면.반응수('1 부스트').isVisible(), true);
      const 인용 = await verify('"1 인용"이 표시된다', await 화면.반응수('1 인용').isVisible(), true);
      await verify('"1 부스트"와 "1 인용"이 따로 표시된다', 부스트 && 인용, true);
    });
  } finally {
    if (둘째 && 인용번호) await 글지우기(둘째, 인용번호);
    if (둘째 && 글) await 부스트취소(둘째, 글.id);
    if (둘째) await 둘째.context().close();
    if (글) await 글지우기(page, 글.id);
  }
});
