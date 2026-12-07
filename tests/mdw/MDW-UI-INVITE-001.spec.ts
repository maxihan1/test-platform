import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-INVITE-001',
  name: '"만기" 기본 [영원히] · "사용 횟수 제한" 기본 [제한 없음] · [초대 링크 생성하기]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
  });

  await test.step('설정 [초대] 진입', async () => {
    await 화면.열기();
    const 만기 = await verify('"만기" 기본 [영원히]가 노출된다', await 화면.선택값(화면.만기), '영원히');
    const 횟수 = await verify('"사용 횟수 제한" 기본 [제한 없음]이 노출된다', await 화면.선택값(화면.사용횟수), '제한 없음');
    const 생성 = await verify('[초대 링크 생성하기]가 노출된다', await 화면.생성.isVisible(), true);
    await verify('"만기" 기본 [영원히] · "사용 횟수 제한" 기본 [제한 없음] · [초대 링크 생성하기]가 노출된다', 만기 && 횟수 && 생성, true);
  });
});
