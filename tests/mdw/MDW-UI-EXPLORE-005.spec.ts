import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-005',
  name: '추천 계정 카드마다 [팔로우] · [다시 보지 않기]가 노출된다',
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

  await test.step('[유행 중] [사람들] 탭 선택', async () => {
    await 화면.탭선택('사람들', '/explore/suggestions');
    await 화면.목록그려질때까지();
    const 카드수 = await 화면.추천카드들.count();
    const 있음 = await verify('추천 계정 카드가 1건 이상 표시된다', 카드수 >= 1, true);
    const 팔로우 = await verify('추천 계정 카드마다 [팔로우]가 노출된다', await 화면.추천카드버튼('팔로우').count(), 카드수);
    const 다시보지않기 = await verify('추천 계정 카드마다 [다시 보지 않기]가 노출된다', await 화면.추천카드버튼('다시 보지 않기').count(), 카드수);
    await verify('추천 계정 카드마다 [팔로우] · [다시 보지 않기]가 노출된다', 있음 && 팔로우 && 다시보지않기, true);
  });
});
