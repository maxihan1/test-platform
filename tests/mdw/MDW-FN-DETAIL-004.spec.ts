import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글고치기 } from './helpers/post-data.helper.js';
import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-004',
  name: '수정된 글 상세 수정 펼침 메뉴의 "수정함" 항목 선택 시 수정 전후 비교 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DETAIL-004 수정된 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글고치기(page, 글.id, `${머리} 고침`);
      await 화면.열기(글.url);
      await verify('내 글 상세 화면이 노출된다', await 화면.중심글.isVisible(), true, { blocker: true });
    });

    await test.step('수정 펼침 메뉴 열기', async () => {
      await 화면.수정이력열기();
      const 보임 = await 화면.수정함항목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"수정함" 항목이 노출된다', 보임, true, { blocker: true });
    });

    await test.step('수정된 글 상세 수정 펼침 메뉴의 "수정함" 항목 선택', async () => {
      await 화면.수정함누르기();
      const 떴다 = await 화면.뜬창.상자.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('수정 전후 비교 창이 노출된다', 떴다, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
