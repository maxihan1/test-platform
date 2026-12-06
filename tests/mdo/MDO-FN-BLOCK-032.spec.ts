import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-032',
  name: '[규칙 만들기] 선택 후 뒤로 가기 시 입력한 단어의 사용자명 규칙이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 새 유저네임 규칙 만들기 화면 · 신규 단어 입력'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 사용자명규칙화면(page);
  const 새규칙 = new 새유저네임규칙화면(page);
  const 단어 = 고유이름('rfw');

  try {
    await test.step('새 유저네임 규칙 만들기 화면 진입 후 신규 단어 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await verify('[규칙 만들기] 버튼이 노출된다', await 새규칙.규칙만들기.isVisible(), true, { blocker: true });
      await 새규칙.채우기(단어);
    });

    await test.step('[규칙 만들기] 선택 후 뒤로 가기', async () => {
      await 새규칙.누른뒤뒤로가기();
      await 목록.열기();
      await verify('입력한 단어의 사용자명 규칙이 두 번 처리되지 않고 1건만 남는다', await 목록.규칙줄(단어).count(), 1);
    });
  } finally {
    await 목록.지우기(단어);
  }
});
