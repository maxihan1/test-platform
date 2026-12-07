import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-010',
  name: '[공개] · [조용한 공개] · [팔로워] · [개인 멘션]과 [아무나] · [팔로워만] · [나에게만] 선택지가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('작성 상자 공개 범위 버튼 선택', async () => {
    await 화면.공개범위창열기();
    await 화면.공개범위목록열기();
    const 공개 = await verify('[공개] 선택지가 노출된다', await 화면.공개범위선택지('공개').isVisible(), true);
    const 조용한공개 = await verify('[조용한 공개] 선택지가 노출된다', await 화면.공개범위선택지('조용한 공개').isVisible(), true);
    const 팔로워 = await verify('[팔로워] 선택지가 노출된다', await 화면.공개범위선택지('팔로워').isVisible(), true);
    const 개인멘션 = await verify('[개인 멘션] 선택지가 노출된다', await 화면.공개범위선택지('개인 멘션').isVisible(), true);
    await 화면.목록닫기();
    await 화면.인용정책열기();
    const 아무나 = await verify('[아무나] 선택지가 노출된다', await 화면.공개범위선택지('아무나').isVisible(), true);
    const 팔로워만 = await verify('[팔로워만] 선택지가 노출된다', await 화면.공개범위선택지('팔로워만').isVisible(), true);
    const 나에게만 = await verify('[나에게만] 선택지가 노출된다', await 화면.공개범위선택지('나에게만').isVisible(), true);
    await verify('[공개] · [조용한 공개] · [팔로워] · [개인 멘션]과 [아무나] · [팔로워만] · [나에게만] 선택지가 노출된다', 공개 && 조용한공개 && 팔로워 && 개인멘션 && 아무나 && 팔로워만 && 나에게만, true);
  });
});
