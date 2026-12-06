import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자채우기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 규칙추가화면 } from './pages/rule-new.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-006',
  name: '[규칙]에 301자 입력 후 [규칙 추가] 선택 시 규칙이 만들어지지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 추가 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('규칙 글자 수 — 301 이상').default(301),
  }),
  expected: z.object({
    생긴수: z.number().describe('생긴 서버 규칙 수').default(0),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 추가 = new 규칙추가화면(page);
  const 목록 = new 서버규칙화면(page);
  const 규칙 = 글자채우기('r', params.글자수);

  try {
    await test.step('서버 규칙 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await verify('[규칙] 입력칸이 노출된다', await 추가.규칙칸.isVisible(), true, { blocker: true });
    });

    await test.step('[규칙]에 301자 입력 후 [규칙 추가] 선택', async () => {
      await 추가.규칙넣기(규칙);
      await 추가.제출();
      await 목록.열기();
      await verify('규칙이 만들어지지 않는다', await 목록.규칙링크(규칙).count(), expected.생긴수);
    });
  } finally {
    await 목록.규칙지우기(규칙);
  }
});
