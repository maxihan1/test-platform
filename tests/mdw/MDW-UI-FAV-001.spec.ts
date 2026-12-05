import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고정글화면 } from './pages/pinned.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-FAV-001',
  name: '고정된 게시물 목록 화면으로 이동한다',
  precondition: ['고정 글이 있는 hana_photo 프로필'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 목록 = new 고정글화면(page);

  await test.step('일반 회원 로그인 후 hana_photo 프로필 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.프로필열기('hana_photo');
    await verify('[고정된 게시물 모두 보기]가 노출된다', await 화면.고정글모두보기.isVisible(), true, { blocker: true });
  });

  await test.step('[고정된 게시물 모두 보기] 선택', async () => {
    await 화면.고정글모두보기누르기();
    const 이동 = await 목록.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('고정된 게시물 목록 화면으로 이동한다', 이동, true);
  });
});
