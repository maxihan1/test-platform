import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-006',
  name: '추천할 사람이 없는 [사람들] 탭 선택 시 "아직 유행하는 것이 없습니다. 나중에 다시 확인하세요!" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행중화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 [유행 중] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.비어도열기();
      await verify('[유행 중] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('추천할 사람이 없는 [사람들] 탭 선택', async () => {
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v2/suggestions', { json: [] });
      await 화면.탭선택('사람들', '/explore/suggestions');
      await 화면.목록그려질때까지();
      await verify('"아직 유행하는 것이 없습니다. 나중에 다시 확인하세요!" 문구가 노출된다', await 화면.빈안내.isVisible(), true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
