import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 사용자명규칙편집화면 } from './pages/username-block-edit.page.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-010',
  name: '사용자명 규칙 편집 화면에 [변경 사항을 저장] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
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
  const 편집 = new 사용자명규칙편집화면(page);
  const 단어 = 고유이름('rfw');

  try {
    await test.step('사용자명 규칙 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await 새규칙.채우기(단어);
      await 새규칙.만들기누르기();
      await 목록.열기();
      await verify('케이스가 만든 규칙 행이 노출된다', await 목록.규칙줄(단어).isVisible(), true, { blocker: true });
    });

    await test.step('사용자명 규칙 편집 화면 진입', async () => {
      await 목록.편집열기(단어);
      await verify('사용자명 규칙 편집 화면에 [변경 사항을 저장] 버튼이 노출된다', await 편집.저장.isVisible(), true);
    });
  } finally {
    await 목록.지우기(단어);
  }
});
