import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 응답붙잡기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-023',
  name: '이미지 첨부 시 "업로드 중..." 동안 [게시] 버튼이 비활성화된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('이미지 첨부', async () => {
      풀기 = (await 응답붙잡기(page, (주소, 메서드) => 메서드 === 'POST' && /^\/api\/v2\/media$/.test(주소.pathname))).풀기;
      await 화면.첨부하기([그림파일()]);
      const 떴다 = await 화면.문구('업로드 중...').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 업로드중 = await verify('"업로드 중..." 문구가 노출된다', 떴다, true);
      const 막힘 = await verify('[게시] 버튼이 비활성 상태로 표시된다', await 화면.게시.isDisabled(), true);
      await verify('"업로드 중..." 동안 [게시] 버튼이 비활성화된다', 업로드중 && 막힘, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
