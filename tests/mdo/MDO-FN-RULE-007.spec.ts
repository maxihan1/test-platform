import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 규칙수정화면 } from './pages/rule-edit.page.js';
import { 규칙추가화면 } from './pages/rule-new.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-007',
  name: '그 규칙 수정 화면 진입 시 [번역 추가] 항목이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 서버 규칙'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 규칙추가화면(page);
  const 목록 = new 서버규칙화면(page);
  const 수정 = new 규칙수정화면(page);
  const 규칙 = `자동 테스트 규칙 ${고유이름('r')}`;

  try {
    await test.step('서버 규칙 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.규칙만들기(규칙);
    });

    await test.step('그 규칙 수정 화면 진입', async () => {
      await 수정.열기((await 목록.규칙번호(규칙)) ?? '');
      await verify('규칙 수정 화면에 그 규칙이 노출된다', await 수정.규칙칸.inputValue(), 규칙, { blocker: true });
      await verify('[번역 추가] 항목이 노출된다', await 수정.번역추가.isVisible(), true);
    });
  } finally {
    await 목록.규칙지우기(규칙);
  }
});
