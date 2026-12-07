import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-FILTER-001',
  name: '[필터 추가]와 필터 "스포일러" 줄의 "개의 키워드" · [삭제]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 목록 = new 필터목록화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('/filters 화면 진입', async () => {
    await 목록.열기();
    const 추가 = await verify('[필터 추가]가 노출된다', await 목록.추가.isVisible(), true);
    const 필터 = await verify('필터 "스포일러" 줄이 노출된다', await 목록.필터('스포일러').isVisible(), true);
    const 키워드 = await verify('"개의 키워드" 문구가 노출된다', await 목록.문구('개의 키워드').isVisible(), true);
    const 삭제 = await verify('[삭제]가 노출된다', await 목록.삭제들.first().isVisible(), true);
    await verify('[필터 추가]와 필터 "스포일러" 줄의 "개의 키워드" · [삭제]가 노출된다', 추가 && 필터 && 키워드 && 삭제, true);
  });
});
