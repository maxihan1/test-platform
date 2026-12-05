import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-006',
  name: 'yuna_locked 가 "먼저 팔로우해야합니다"로 노출된다',
  precondition: ['컬렉션 만들기 1/2 단계'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);

  await test.step('일반 회원 로그인 후 컬렉션 만들기 1/2 단계 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 만들기.열기();
    await verify('[추가할 계정 검색] 칸이 노출된다', await 만들기.검색칸.isVisible(), true, { blocker: true });
  });

  await test.step('yuna_locked 검색', async () => {
    await 만들기.계정검색('yuna_locked', 'yuna_locked');
    await verify('yuna_locked 가 "먼저 팔로우해야합니다"로 노출된다', await 만들기.묶음안후보('먼저 팔로우해야합니다', 'yuna_locked').isVisible(), true);
  });
});
