import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-044',
  name: '두 번째 사용자 공개 글을 공개 범위 [팔로워]로 인용 후 [게시] 선택 시 "팔로워 및 언급된 사용자에게 공유하시겠습니까?" 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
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
  const 머리 = 'MDW-FN-COMPOSE-044 둘째 글';
  const 인용글 = 'MDW-FN-COMPOSE-044 팔로워 인용';
  let 남: 다른계정글 | undefined;
  let 글번호 = '';

  try {
    await test.step('두 번째 사용자 공개 글 게시 후 일반 회원으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 인용글);
      await 글화면.열기(남.글.url);
      await verify('두 번째 사용자 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 공개 글을 공개 범위 [팔로워]로 인용 후 [게시] 선택', async () => {
      await 글화면.부스트메뉴열기();
      await 글화면.메뉴항목선택('인용');
      await 화면.인용될때까지();
      await 화면.공개범위바꾸기('팔로워');
      await 화면.쓰기(인용글);
      글번호 = (await 화면.게시하고응답기다리기(5_000))?.id ?? '';
      await verify('"팔로워 및 언급된 사용자에게 공유하시겠습니까?" 창이 노출된다', await 화면.창문구('팔로워 및 언급된 사용자에게 공유하시겠습니까?').isVisible(), true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
    await 다른계정정리(남);
  }
});
