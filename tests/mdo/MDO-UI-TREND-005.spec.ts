import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 팔로우추천화면 } from './pages/follow-recommendations.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TREND-005',
  name: '[언어 필터] · [상태] [활성] · [숨겨짐] · [팔로우 추천 숨기기] 가 노출되고 [숨겨짐] 선택 뒤 [팔로우 추천 복원] 이 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 팔로우추천화면(page);
  let 앞확인 = false;

  await test.step('팔로우 추천 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[팔로우 추천] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '팔로우 추천', { blocker: true });
    const 확인1 = await verify('[언어 필터] 선택 상자가 노출된다', await 화면.언어필터.isVisible(), true);
    const 확인2 = await verify('[상태] [활성] 링크가 노출된다', await 화면.활성.isVisible(), true);
    const 확인3 = await verify('[숨겨짐] 링크가 노출된다', await 화면.숨겨짐.isVisible(), true);
    const 확인4 = await verify('[팔로우 추천 숨기기] 버튼이 노출된다', await 화면.숨기기버튼.isVisible(), true);
    앞확인 = 확인1 && 확인2 && 확인3 && 확인4;
  });

  await test.step('[숨겨짐] 선택', async () => {
    await Promise.all([page.waitForURL(/status=suppressed/), 화면.숨겨짐.click()]);
    const 확인5 = await verify('[팔로우 추천 복원] 버튼이 노출된다', await 화면.복원버튼.isVisible(), true);
    await verify('[언어 필터] · [상태] [활성] · [숨겨짐] · [팔로우 추천 숨기기] 가 노출되고 [숨겨짐] 선택 뒤 [팔로우 추천 복원] 이 노출된다', 앞확인 && 확인5, true);
  });
});
