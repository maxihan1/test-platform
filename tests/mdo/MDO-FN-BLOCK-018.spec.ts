import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-018',
  name: '같은 단어로 [규칙 만들기] 선택 시 규칙이 하나 더 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 사용자명 규칙'],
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
    await test.step('사용자명 규칙 생성 후 새 유저네임 규칙 만들기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await 새규칙.채우기(단어);
      await 새규칙.만들기누르기();
      await 새규칙.열기();
      await verify('[규칙 만들기] 버튼이 노출된다', await 새규칙.규칙만들기.isVisible(), true, { blocker: true });
    });

    await test.step('같은 단어로 [규칙 만들기] 선택', async () => {
      await 새규칙.채우기(단어);
      await 새규칙.만들기누르기();
      const 오류 = await verify('오류가 노출된다', await 새규칙.틀.알림.오류.isVisible(), true);
      await 목록.열기();
      const 하나 = await verify('규칙이 하나 더 만들어지지 않는다', await 목록.규칙줄(단어).count(), 1);
      await verify('규칙이 하나 더 만들어지지 않고 오류가 노출된다', 하나 && 오류, true);
    });
  } finally {
    await 목록.지우기(단어);
  }
});
