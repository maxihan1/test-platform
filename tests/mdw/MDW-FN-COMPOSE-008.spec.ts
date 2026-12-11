import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-008',
  name: '공개 범위 [조용한 공개] 상태에서 본문에 "#테스트" 입력 시 "이 게시물은 전체공개가 아니기 때문에 어떤 해시태그로도 검색 되지 않습니다" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    해시태그: z.string().min(2).describe('입력할 해시태그 — # 으로 시작하는 한 단어').default('#테스트'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('공개 범위 [조용한 공개] 상태에서 본문에 "#테스트" 입력', async () => {
    await 화면.공개범위바꾸기('조용한 공개');
    await 화면.쓰기(params.해시태그);
    const 떴다 = await 화면.문구('이 게시물은 전체공개가 아니기 때문에 어떤 해시태그로도 검색 되지 않습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"이 게시물은 전체공개가 아니기 때문에 어떤 해시태그로도 검색 되지 않습니다" 문구가 노출된다', 떴다, true);
  });
});
