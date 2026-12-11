import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-007',
  name: '내 글 [삭제] 선택 후 확인 창 [삭제] 선택 시 "게시물 삭제됨" 알림이 노출되고 목록에서 그 글이 사라진다',
  precondition: ['내 공개 글이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-CARD-007 지울 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.프로필열기('qa_user1');
      await verify('내 글이 게시된다', 글.id !== '', true, { blocker: true });
    });

    await test.step('내 글 [삭제] 선택 후 확인 창 [삭제] 선택', async () => {
      const 카드 = 글화면.글들.글(머리);
      await 글화면.카드메뉴열기(카드);
      await 글화면.메뉴항목선택('삭제');
      await 글화면.창버튼누르기('삭제');
      const 알림 = await 글화면.알림('게시물 삭제됨').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 사라짐 = await 카드.상자.waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
      await verify('"게시물 삭제됨" 알림이 노출되고 목록에서 그 글이 사라진다', 알림 && 사라짐, true);
    });
  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
