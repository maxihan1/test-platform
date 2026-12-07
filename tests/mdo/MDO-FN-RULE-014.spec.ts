import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 규칙추가화면 } from './pages/rule-new.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-014',
  name: '[규칙 추가] 선택 후 뒤로 가기 시 입력한 서버 규칙이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 화면 · 신규 규칙 입력'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    생긴수: z.number().describe('생긴 서버 규칙 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 추가 = new 규칙추가화면(page);
  const 목록 = new 서버규칙화면(page);
  const 규칙 = `자동 테스트 규칙 ${고유이름('r')}`;

  try {
    await test.step('서버 규칙 추가 화면에서 신규 규칙 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await 추가.규칙넣기(규칙);
      await verify('[규칙] 입력칸에 신규 규칙이 들어간다', await 추가.규칙칸.inputValue(), 규칙, { blocker: true });
    });

    await test.step('[규칙 추가] 선택 후 뒤로 가기', async () => {
      await 추가.제출후뒤로가기();
      await 목록.열기();
      await verify('입력한 서버 규칙이 두 번 처리되지 않고 1건만 남는다', await 목록.규칙링크(규칙).count(), expected.생긴수);
    });
  } finally {
    await 목록.규칙지우기(규칙);
  }
});
