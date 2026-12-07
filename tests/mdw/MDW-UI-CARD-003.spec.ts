import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-003',
  name: '다중 선택 투표에 체크박스와 [투표] 버튼, 마감된 투표에 "마감"이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 다중 = 화면.글들.글('주로 쓰는 언어를 모두 골라 주세요');
  const 마감 = 화면.글들.글('지난주 스터디 주제 투표');

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
  });

  await test.step('minjun_dev 프로필 화면 진입', async () => {
    await 화면.프로필열기('minjun_dev');
    await 다중.끌어오기();
    const 체크 = await verify('다중 선택 투표에 체크박스가 노출된다', await 화면.카드체크(다중).first().isVisible(), true);
    const 투표 = await verify('다중 선택 투표에 [투표] 버튼이 노출된다', await 화면.카드버튼(다중, '투표').isVisible(), true);
    await 마감.끌어오기();
    const 끝 = await verify('마감된 투표에 "마감"이 노출된다', await 화면.카드문구(마감, '마감').isVisible(), true);
    await verify('다중 선택 투표에 체크박스와 [투표] 버튼, 마감된 투표에 "마감"이 노출된다', 체크 && 투표 && 끝, true);
  });
});
