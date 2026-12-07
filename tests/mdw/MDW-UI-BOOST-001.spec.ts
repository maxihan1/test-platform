import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-001',
  name: '"부스트 또는 인용" 메뉴에 [부스트] · [인용]이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-BOOST-001 공개 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 공개범위: 'public' });
      await 글화면.열기(글.url);
      await verify('내 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('공개 글 부스트 아이콘 선택', async () => {
      await 글화면.부스트메뉴열기();
      const 부스트 = await verify('[부스트]가 노출된다', await 글화면.정확한메뉴항목('부스트').isVisible(), true);
      const 인용 = await verify('[인용]이 노출된다', await 글화면.정확한메뉴항목('인용').isVisible(), true);
      await verify('"부스트 또는 인용" 메뉴에 [부스트] · [인용]이 노출된다', 부스트 && 인용, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
