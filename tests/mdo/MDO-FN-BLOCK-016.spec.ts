import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-016',
  name: '[일치할 단어]에 신규 단어 입력 후 [규칙 만들기] 선택 시 "사용자명 규칙을 생성했습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 유저네임 규칙 만들기 화면'],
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
    await test.step('새 유저네임 규칙 만들기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await verify('[새 유저네임 규칙 만들기] 제목이 노출된다', ((await 새규칙.틀.제목.textContent()) ?? '').trim(), '새 유저네임 규칙 만들기', { blocker: true });
    });

    await test.step('[일치할 단어]에 신규 단어 입력 후 [규칙 만들기] 선택', async () => {
      await 새규칙.채우기(단어);
      await 새규칙.만들기누르기();
      await verify('"사용자명 규칙을 생성했습니다" 알림이 노출된다', await 새규칙.틀.알림.글('사용자명 규칙을 생성했습니다').isVisible(), true);
    });
  } finally {
    await 목록.지우기(단어);
  }
});
