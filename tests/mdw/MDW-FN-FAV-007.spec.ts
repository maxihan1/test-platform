import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 알림생겼나 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-007',
  name: '일반 회원으로 그 글 [북마크] 선택 시 두 번째 사용자 [알림]에 새 알림이 추가되지 않는다',
  precondition: ['두 번째 사용자 공개 글'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-FAV-007 둘째 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 공개 글 게시 후 일반 회원으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.userId, params.userPassword);
      await 글화면.열기(남.글.url);
      await verify('두 번째 사용자 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('일반 회원으로 그 글 [북마크] 선택', async () => {
      if (!남) throw new Error('두 번째 사용자 글이 없다');
      await 글화면.북마크누르기();
      await verify('두 번째 사용자 [알림]에 새 알림이 추가되지 않는다', await 알림생겼나(남.창, 남.글.id, undefined, 12), false);
    });
  } finally {
    await 다른계정정리(남);
  }
});
