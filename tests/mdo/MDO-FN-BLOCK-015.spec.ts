import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-015',
  name: '[일치할 단어]에 "tc-규칙!" 입력 후 [규칙 만들기] 선택 시 규칙이 만들어지지 않는다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 새 유저네임 규칙 만들기 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    단어: z.string().min(1).describe('일치할 단어 입력 — 영문 · 숫자 · 밑줄 밖의 글자가 든 단어').default('tc-규칙!'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 사용자명규칙화면(page);
  const 새규칙 = new 새유저네임규칙화면(page);

  try {
    await test.step('새 유저네임 규칙 만들기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await verify('[새 유저네임 규칙 만들기] 제목이 노출된다', ((await 새규칙.틀.제목.textContent()) ?? '').trim(), '새 유저네임 규칙 만들기', { blocker: true });
    });

    await test.step('[일치할 단어]에 "tc-규칙!" 입력 후 [규칙 만들기] 선택', async () => {
      await 새규칙.채우기(params.단어);
      await 새규칙.만들기누르기();
      await 목록.열기();
      await verify('규칙이 만들어지지 않는다', await 목록.규칙줄(params.단어).count(), 0);
    });
  } finally {
    await 목록.지우기(params.단어);
  }
});
