import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 팔로잉번호들, 다시팔로우 } from './helpers/profile-data.helper.js';
import { 관계관리화면 } from './pages/relationships.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-RELMGMT-002',
  name: '"정말로 선택된 팔로우를 끊으시겠습니까?" 확인 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 관계 = new 관계관리화면(page);
  let 이전: string[] = [];

  try {
    await test.step('일반 회원 로그인 후 /relationships 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      이전 = await 팔로잉번호들(page);
      await 관계.열기();
      await verify('daily_woo 팔로잉 줄이 노출된다', await 관계.줄선택칸('daily_woo').isVisible(), true, { blocker: true });
    });

    await test.step('팔로잉 한 명 체크 후 [선택한 사용자들을 팔로우 해제] 선택', async () => {
      const 창글 = await 관계.일괄해제누르기('daily_woo');
      await verify('"정말로 선택된 팔로우를 끊으시겠습니까?" 확인 창이 노출된다', 창글.includes('정말로 선택된 팔로우를 끊으시겠습니까?'), true);
    });
  } finally {
    if (이전.length > 0) await 다시팔로우(page, 이전);
  }
});
