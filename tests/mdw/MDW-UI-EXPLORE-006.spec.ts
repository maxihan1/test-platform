import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-006',
  name: '해시태그 줄에 "명의 사용자" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행중화면(page);

  await test.step('일반 회원 로그인 후 [유행 중] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.비어도열기();
    await verify('[유행 중] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });

  await test.step('[유행 중] [해시태그] 탭 선택', async () => {
    await 화면.탭선택('해시태그', '/explore/tags');
    const 떴다 = await 화면.문구('명의 사용자').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('해시태그 줄에 "명의 사용자" 문구가 노출된다', 떴다, true);
  });
});
