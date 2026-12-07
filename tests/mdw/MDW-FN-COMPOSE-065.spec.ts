import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글고치기 } from './helpers/post-data.helper.js';
import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-065',
  name: '수정된 글 상세에서 "마지막으로 편집됨" 선택 시 머리에 "번 수정됨"이 든 펼침 메뉴가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-COMPOSE-065 수정된 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시 뒤 수정', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글고치기(page, 글.id, `${머리} 고침`);
      await 화면.열기(글.url);
      await verify('수정된 글 상세에 "마지막으로 편집됨"이 노출된다', await 화면.수정이력.isVisible(), true, { blocker: true });
    });

    await test.step('수정된 글 상세에서 "마지막으로 편집됨" 선택', async () => {
      await 화면.수정이력열기();
      await verify('머리에 "번 수정됨"이 든 펼침 메뉴가 노출된다', await 화면.메뉴문구(/번 수정됨/).isVisible(), true);
    });
  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
