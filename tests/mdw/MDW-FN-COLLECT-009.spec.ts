import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-009',
  name: '컬렉션 설명에 101자 입력 시 설명 입력칸에 100자까지만 입력된다',
  precondition: ['컬렉션 만들기 2/2 단계'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(101).describe('넣을 컬렉션 설명 글자 수 — 101자 이상').default(101),
  }),
  expected: z.object({
    입력된글자수: z.number().describe('입력칸에 남은 글자 수').default(100),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 만들기 = new 컬렉션만들기화면(page);

  await test.step('일반 회원 로그인 후 컬렉션 만들기 2/2 단계 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 만들기.열기();
    await 만들기.계정추가('hana_photo', 'hana_photo');
    await 만들기.다음단계로();
    await verify('컬렉션 만들기 2/2 단계 화면이 노출된다', await 만들기.이름칸.isVisible(), true, { blocker: true });
  });

  await test.step('설명에 101자 입력', async () => {
    await 만들기.칸채우기(만들기.설명칸, '가'.repeat(params.글자수));
    await verify('설명 입력칸에 100자까지만 입력된다', await 만들기.칸길이(만들기.설명칸), expected.입력된글자수);
  });
});
