import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-045',
  name: '내 공개 글을 공개 범위 [팔로워]로 인용 후 [게시] 선택 시 "팔로워 및 언급된 사용자에게 공유하시겠습니까?" 창이 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-045 인용할 글';
  let 글: 올린글 | undefined;
  let 인용번호 = '';

  try {
    await test.step('일반 회원 로그인 후 내 공개 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 공개 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('내 공개 글을 공개 범위 [팔로워]로 인용 후 [게시] 선택', async () => {
      await 글화면.부스트메뉴열기();
      await 글화면.메뉴항목선택('인용');
      await 화면.인용될때까지();
      await 화면.공개범위바꾸기('팔로워');
      await 화면.쓰기('MDW-FN-COMPOSE-045 팔로워 인용');
      인용번호 = (await 화면.게시하고응답기다리기(10_000))?.id ?? '';
      await verify('"팔로워 및 언급된 사용자에게 공유하시겠습니까?" 창이 노출되지 않는다', await 화면.창문구('팔로워 및 언급된 사용자에게 공유하시겠습니까?').isVisible(), false);
    });

  } finally {
    if (인용번호) await 글지우기(page, 인용번호);
    if (글) await 글지우기(page, 글.id);
  }
});
