import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 팔로우해시태그화면 } from './pages/followed-tags.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-TAG-004',
  name: '#오늘의사진 · #카페 줄과 [팔로우 해제]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 팔로우해시태그화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('/followed_tags 화면 진입', async () => {
    await 화면.열기();
    const 사진 = await verify('#오늘의사진 줄이 노출된다', await 화면.줄('오늘의사진').isVisible(), true);
    const 카페 = await verify('#카페 줄이 노출된다', await 화면.줄('카페').isVisible(), true);
    const 해제 = await verify('[팔로우 해제]가 노출된다', await 화면.줄버튼('카페', '팔로우 해제').isVisible(), true);
    await verify('#오늘의사진 · #카페 줄과 [팔로우 해제]가 노출된다', 사진 && 카페 && 해제, true);
  });
});
