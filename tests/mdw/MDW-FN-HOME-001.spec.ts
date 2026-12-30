import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 피드에서굴려찾기 } from './helpers/feed.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-001',
  name: '[홈] 화면 진입 시 목록에 "팔로우할 만한 사람" 카드가 노출된다',
  precondition: ['4시간보다 오래된 글이 홈에 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 홈.열기();
    await 홈.목록그려질때까지();
    const 떴다 = await 피드에서굴려찾기(page, 홈.팔로우추천);
    await verify('목록에 "팔로우할 만한 사람" 카드가 노출된다', 떴다, true);
  });
});
