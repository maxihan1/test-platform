import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 자동삭제화면 } from './pages/statuses-cleanup.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CLEANUP-001',
  name: '"오래된 게시물 자동 삭제"와 기한 [1주] ~ [2년] 선택지가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 자동삭제화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('/statuses_cleanup 화면 진입', async () => {
    await 화면.열기();
    const 기한들 = (await 화면.기한선택지()).map((글) => 글.replace(/\s/g, ''));
    const 사용 = await verify('"오래된 게시물 자동 삭제"가 노출된다', await 화면.사용.isVisible(), true);
    const 처음 = await verify('기한 [1주] 선택지가 노출된다', 기한들.includes('1주'), true);
    const 끝 = await verify('기한 [2년] 선택지가 노출된다', 기한들.includes('2년'), true);
    await verify('"오래된 게시물 자동 삭제"와 기한 [1주] ~ [2년] 선택지가 노출된다', 사용 && 처음 && 끝, true);
  });
});
