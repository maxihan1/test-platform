import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-013',
  name: '항목 칸 2개("1번째 옵션" · "2번째 옵션") · 기간 [1일] · [단일 선택]이 노출된다',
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

  await test.step('[설문 추가] 버튼 선택', async () => {
    await 화면.설문켜기();
    const 첫칸 = await verify('"1번째 옵션" 항목 칸이 노출된다', await 화면.첫옵션.isVisible(), true);
    const 둘째칸 = await verify('"2번째 옵션" 항목 칸이 노출된다', await 화면.둘째옵션.isVisible(), true);
    const 기간 = await verify('기간 [1일]이 노출된다', await 화면.고른값(화면.투표기간), '1일');
    const 형식 = await verify('[단일 선택]이 노출된다', await 화면.고른값(화면.투표형식), '단일 선택');
    await verify('항목 칸 2개("1번째 옵션" · "2번째 옵션") · 기간 [1일] · [단일 선택]이 노출된다', 첫칸 && 둘째칸 && 기간 && 형식, true);
  });
});
