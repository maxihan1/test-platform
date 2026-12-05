import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-005',
  name: '본문에 501자 입력 시 남은 글자 수가 붉게 표시되고 [게시] 버튼이 비활성화된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('본문 글자 수 — 501~1000자').default(501),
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

  await test.step('본문에 501자 입력', async () => {
    await 화면.쓰기('가'.repeat(params.글자수));
    await 화면.남은글자수기다리기(String(500 - params.글자수));
    const 붉음 = await verify('남은 글자 수가 붉게 표시된다', await 화면.글자수넘침인가(), true);
    const 막힘 = await verify('[게시] 버튼이 비활성 상태로 변경된다', await 화면.게시.isDisabled(), true);
    await verify('남은 글자 수가 붉게 표시되고 [게시] 버튼이 비활성화된다', 붉음 && 막힘, true);
  });
});
