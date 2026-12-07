import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-003',
  name: '서버 규칙 화면 진입 시 "아직 정의된 서버 규칙이 없습니다." 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    규칙수: z.number().describe('서버 규칙 수').default(0),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버규칙화면(page);

  await test.step('서버 규칙 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('서버 규칙 목록이 0건 표시된다', await 화면.규칙제목들.count(), expected.규칙수, { blocker: true });
    await verify('"아직 정의된 서버 규칙이 없습니다." 문구가 노출된다', await 화면.비어있음.isVisible(), true);
  });
});
