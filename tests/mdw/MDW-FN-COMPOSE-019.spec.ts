import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 크기그림파일 } from './helpers/media-file.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-019',
  name: '16,777,215바이트 이미지 첨부 시 첨부가 오류 없이 작성 상자에 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    크기바이트: z.number().int().describe('이미지 크기(바이트) — 1~16,777,215바이트').default(16_777_215),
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

  await test.step('16,777,215바이트 이미지 첨부', async () => {
    const 첨부번호 = await 화면.첨부하고번호(크기그림파일(params.크기바이트));
    if (첨부번호 !== '') await 화면.첨부될때까지(1);
    const 표시 = await verify('첨부가 작성 상자에 표시된다', await 화면.첨부수정들.count(), 1);
    const 오류없음 = await verify('오류 알림이 노출되지 않는다', await 화면.알림글(), '');
    await verify('첨부가 오류 없이 작성 상자에 표시된다', 표시 && 오류없음, true);
  });
});
