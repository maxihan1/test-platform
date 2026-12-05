import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-062',
  name: '팔로워만 글의 [답장] 버튼 선택 시 답장 공개 범위가 [팔로워]로 표시된다',
  precondition: ['기본 공개 범위가 공개인 일반 회원 로그인 상태'],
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
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-062 팔로워만 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 팔로워만 글 게시 후 일반 회원으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리, { visibility: 'private' });
      await 로그인하기(page, params.userId, params.userPassword);
      await 관계바꾸기(page, (params.user2Id ?? '').split('@')[0] ?? '', 'follow');
      await 글화면.열기(남.글.url);
      await verify('두 번째 사용자 팔로워만 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('팔로워만 글의 [답장] 버튼 선택', async () => {
      await 글화면.답장누르기();
      await 화면.답장될때까지();
      await verify('답장 공개 범위가 [팔로워]로 표시된다', await 화면.공개범위.innerText(), '팔로워');
    });

  } finally {
    await 다른계정정리(남);
  }
});
