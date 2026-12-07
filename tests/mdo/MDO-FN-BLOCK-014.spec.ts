import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-014',
  name: '사용자명 규칙 화면 진입 시 "<단어> 포함" 과 "가입 차단" 이 표시된 행과 전체 선택 · [삭제] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 [포함] · 가입 차단 사용자명 규칙'],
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
    await test.step('사용자명 규칙 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await 새규칙.채우기(단어, '포함');
      await 새규칙.만들기누르기();
      await 목록.열기();
      await verify('케이스가 만든 규칙 행이 노출된다', await 목록.규칙줄(단어).isVisible(), true, { blocker: true });
      const 행글 = ((await 목록.규칙줄(단어).textContent()) ?? '').replace(/\s+/g, ' ');
      const 포함 = await verify('"<단어> 포함" 이 표시된 행이 노출된다', 행글.includes(`${단어} 포함`), true);
      const 차단 = await verify('"가입 차단" 이 표시된 행이 노출된다', 행글.includes('가입 차단'), true);
      const 전체 = await verify('전체 선택이 노출된다', await 목록.표.전체선택.isVisible(), true);
      const 삭제 = await verify('[삭제] 가 노출된다', await 목록.삭제.isVisible(), true);
      await verify('"<단어> 포함" 과 "가입 차단" 이 표시된 행과 전체 선택 · [삭제] 가 노출된다', 포함 && 차단 && 전체 && 삭제, true);
    });
  } finally {
    await 목록.지우기(단어);
  }
});
