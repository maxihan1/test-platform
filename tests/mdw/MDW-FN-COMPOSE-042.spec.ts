import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-042',
  name: '다른 글 [부스트 또는 인용] 메뉴 [인용] 선택 시 작성 상자에 인용이 추가되지 않는다',
  precondition: ['내 글 수정 중인 작성 상자'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-042';
  let 고칠글: 올린글 | undefined;
  let 다른글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 두 개 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      고칠글 = await 글올리기(page, `${머리} 고칠 글`, { 공개범위: 'public' });
      다른글 = await 글올리기(page, `${머리} 다른 글`, { 공개범위: 'public' });
      await 글화면.프로필열기('qa_user1');
      await verify('내 글 두 개가 노출된다', await 글화면.문구(`${머리} 다른 글`).isVisible(), true, { blocker: true });
    });

    await test.step('내 글 수정 시작', async () => {
      await 글화면.카드메뉴열기(글화면.글들.글(`${머리} 고칠 글`));
      await 글화면.메뉴항목선택('수정');
      await 화면.수정될때까지();
      await verify('작성 상자에 [수정] 버튼이 노출된다', await 화면.수정제출.isVisible(), true, { blocker: true });
    });

    await test.step('다른 글 [부스트 또는 인용] 메뉴 [인용] 선택', async () => {
      await 글화면.카드부스트메뉴열기(글화면.글들.글(`${머리} 다른 글`));
      await 글화면.메뉴항목선택('인용');
      await 글화면.메뉴닫힐때까지();
      await verify('작성 상자에 인용이 추가되지 않는다', await 화면.인용취소.isVisible(), false);
    });
  } finally {
    if (고칠글) await 글지우기(page, 고칠글.id);
    if (다른글) await 글지우기(page, 다른글.id);
  }
});
