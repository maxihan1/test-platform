import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-TAG-005',
  name: '하위 메뉴가 펼쳐진다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('[팔로우 중인 해시태그] 펼침 버튼이 노출된다', await 홈.팔로우해시태그펼침.isVisible(), true, { blocker: true });
  });

  await test.step('오른쪽 열 [팔로우 중인 해시태그] 펼침 선택', async () => {
    await 홈.팔로우해시태그펼치기();
    const 펼침 = await 홈.팔로우해시태그('카페').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('하위 메뉴가 펼쳐진다', 펼침, true);
  });
});
