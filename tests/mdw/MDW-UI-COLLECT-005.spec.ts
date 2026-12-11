import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-005',
  name: '"1/2 단계"와 "누구를 이 컬렉션에서 추천할까요?" · [추가할 계정 검색] · "이 컬렉션엔 아직 아무도 없습니다"가 노출되고 계정 추가 후 [계속]이 노출된다',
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

  let 첫화면 = false;

  await test.step('/collections/new 화면 진입', async () => {
    await 만들기.열기();
    const 단계 = await verify('"1/2 단계"와 "누구를 이 컬렉션에서 추천할까요?"가 노출된다', (await 만들기.문구('1/2 단계').isVisible()) && (await 만들기.질문.isVisible()), true);
    const 검색 = await verify('[추가할 계정 검색]이 노출된다', await 만들기.검색칸.isVisible(), true);
    const 빈안내 = await verify('"이 컬렉션엔 아직 아무도 없습니다"와 "최대 25 개의 계정 추가"가 노출된다', (await 만들기.문구('이 컬렉션엔 아직 아무도 없습니다').isVisible()) && (await 만들기.문구('최대 25 개의 계정 추가').isVisible()), true);
    첫화면 = 단계 && 검색 && 빈안내;
  });

  await test.step('hana_photo 계정 추가', async () => {
    await 만들기.계정검색('hana_photo', 'hana_photo');
    await 만들기.후보('hana_photo').click();
    const 계속 = await verify('계정 추가 후 [계속] 버튼이 노출된다', await 나타났나(만들기.계속), true);
    await verify('"1/2 단계"와 "누구를 이 컬렉션에서 추천할까요?" · [추가할 계정 검색] · "이 컬렉션엔 아직 아무도 없습니다"가 노출되고 계정 추가 후 [계속]이 노출된다', 첫화면 && 계속, true);
  });
});
