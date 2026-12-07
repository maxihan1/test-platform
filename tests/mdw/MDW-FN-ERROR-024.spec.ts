import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-024',
  name: '[홈] 목록 500 응답 상태에서 [홈] 진입 시 알림 막대에 제목 "500"과 서버 오류 문장이 노출된다',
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
  const 서버오류 = '서버에 일시적인 문제가 생겼습니다';
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('[홈] 목록 500 응답 상태에서 [홈] 진입', async () => {
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/timelines/home', { 상태: 500, json: { error: 서버오류 } });
      await 홈.목록열기();
      const 떴다 = await 오류.알림띠(서버오류).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 문장 = await verify('알림 막대에 서버 오류 문장 "서버에 일시적인 문제가 생겼습니다"가 노출된다', 떴다, true);
      const 제목 = await verify('알림 막대에 제목 "500"이 노출된다', await 오류.알림띠제목('500').isVisible(), true);
      await verify('알림 막대에 제목 "500"과 서버 오류 문장이 노출된다', 문장 && 제목, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
