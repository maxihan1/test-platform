import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-019',
  name: '화면 조각 불러오기 실패 상태에서 [리스트] 화면 진입 시 "네트워크 오류" 화면과 [다시 시도] · [홈으로 돌아가기]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 오류 = new 오류화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 홈.열기();
      await verify('[리스트] 메뉴가 노출된다', await 홈.메뉴.메뉴('리스트').isVisible(), true, { blocker: true });
    });

    await test.step('화면 조각 불러오기 실패 상태에서 [리스트] 화면 진입', async () => {
      풀기 = await 응답바꾸기(page, (주소) => /^\/packs\/.+\.js$/.test(주소.pathname), { 끊기: true });
      await 홈.메뉴선택('리스트');
      const 떴다 = await 오류.문구('네트워크 오류').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 화면 = await verify('"네트워크 오류" 화면이 노출된다', 떴다, true);
      const 다시 = await verify('[다시 시도]가 노출된다', await 오류.다시시도.isVisible(), true);
      const 홈으로 = await verify('[홈으로 돌아가기]가 노출된다', await 오류.홈으로.isVisible(), true);
      await verify('"네트워크 오류" 화면과 [다시 시도] · [홈으로 돌아가기]가 노출된다', 화면 && 다시 && 홈으로, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
