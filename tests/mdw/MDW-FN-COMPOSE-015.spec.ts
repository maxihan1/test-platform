import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-015',
  name: '이미지 4개 첨부 시 첨부 4개가 작성 상자에 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    첨부수: z.number().int().describe('첨부할 이미지 수 — 1~4개').default(4),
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

  await test.step('이미지 4개 첨부', async () => {
    await 화면.첨부하기(Array.from({ length: params.첨부수 }, (_, 순번) => 그림파일(`tc${String(순번)}.png`)));
    await 화면.첨부될때까지(params.첨부수);
    await verify('첨부 4개가 작성 상자에 표시된다', await 화면.첨부수정들.count(), params.첨부수);
  });
});
