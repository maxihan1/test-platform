import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-013',
  name: '탭 [활동] · [미디어] · [추천]과 "고정됨" 글이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('hana_photo');
    await verify('hana_photo 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 화면 진입', async () => {

    await 화면.글그려질때까지();
    const 활동 = await verify('[활동] 탭이 노출된다', await 화면.탭('활동').isVisible(), true);
    const 미디어 = await verify('[미디어] 탭이 노출된다', await 화면.탭('미디어').isVisible(), true);
    const 추천 = await verify('[추천] 탭이 노출된다', await 화면.탭('추천').isVisible(), true);
    const 고정 = await verify('"고정됨" 글이 노출된다', await 나타났나(화면.고정글), true);
    await verify('탭 [활동] · [미디어] · [추천]과 "고정됨" 글이 노출된다', 활동 && 미디어 && 추천 && 고정, true);
  });
});
