import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 크기그림파일 } from './helpers/media-file.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-020',
  name: '16MB 초과 이미지 첨부 시 첨부가 거절되고 오류 알림이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    크기바이트: z.number().int().describe('이미지 크기(바이트) — 16,777,217~20,000,000바이트').default(16777217),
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

  await test.step('16MB 초과 이미지 첨부', async () => {
    await 화면.첨부하기([크기그림파일(params.크기바이트)]);
    const 떴다 = await 화면.알림뜰때까지(25_000);
    const 알림 = await verify('오류 알림이 노출된다', 떴다, true);
    const 거절 = await verify('첨부가 거절된다', await 화면.첨부수정들.count(), 0);
    await verify('첨부가 거절되고 오류 알림이 노출된다', 알림 && 거절, true);
  });
});
