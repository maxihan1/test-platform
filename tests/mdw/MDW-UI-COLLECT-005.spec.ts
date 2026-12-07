import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-005',
  name: '"1/2 단계"와 "누구를 이 컬렉션에서 추천할까요?" · [추가할 계정 검색] · [계속]이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('만든 컬렉션이 10개 미만이다', (await 내컬렉션들(page)).length < 10, true, { blocker: true });
  });

  await test.step('/collections/new 화면 진입', async () => {
    await 만들기.열기();
    const 단계 = await verify('"1/2 단계"가 노출된다', await 만들기.문구('1/2 단계').isVisible(), true);
    const 질문 = await verify('"누구를 이 컬렉션에서 추천할까요?"가 노출된다', await 만들기.질문.isVisible(), true);
    const 검색 = await verify('[추가할 계정 검색]이 노출된다', await 만들기.검색칸.isVisible(), true);
    const 계속 = await verify('[계속] 버튼이 노출된다', await 만들기.계속.isVisible(), true);
    await verify('"1/2 단계"와 "누구를 이 컬렉션에서 추천할까요?" · [추가할 계정 검색] · [계속]이 노출된다', 단계 && 질문 && 검색 && 계속, true);
  });
});
