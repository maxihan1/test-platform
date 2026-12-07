import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 확인창글받기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-009',
  name: '사용자명 규칙 삭제 "확실합니까?" 확인 창이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 사용자명 규칙이 있는 사용자명 규칙 화면'],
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
    await test.step('사용자명 규칙 생성 후 사용자명 규칙 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await 새규칙.채우기(단어);
      await 새규칙.만들기누르기();
      await 목록.열기();
      await verify('케이스가 만든 규칙 행이 노출된다', await 목록.규칙줄(단어).isVisible(), true, { blocker: true });
    });

    await test.step('규칙 줄의 [삭제] 선택', async () => {
      const 창 = await 확인창글받기(page, false);
      await 목록.줄삭제누르기(단어);
      await verify('사용자명 규칙 삭제 "확실합니까?" 확인 창이 노출된다', 창.글(), '확실합니까?');
    });
  } finally {
    await 목록.지우기(단어);
  }
});
