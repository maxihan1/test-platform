import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-023',
  name: '웹 앱 충돌 상태에서 [홈] 진입 시 "버그 혹은 브라우저 호환성 문제로 이 페이지를 불러올 수 없습니다."와 [문제 신고]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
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
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('웹 앱 충돌 상태에서 [홈] 진입', async () => {
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/followed_tags', { json: [null] });
      await 오류.열기('/home');
      await 오류.문구('버그 혹은 브라우저 호환성 문제로 이 페이지를 불러올 수 없습니다.').or(홈.팔로우해시태그펼침).waitFor();
      if (await 홈.팔로우해시태그펼침.isVisible()) await 홈.팔로우해시태그펼치기();
      const 떴다 = await 오류.문구('버그 혹은 브라우저 호환성 문제로 이 페이지를 불러올 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 안내 = await verify('"버그 혹은 브라우저 호환성 문제로 이 페이지를 불러올 수 없습니다."가 노출된다', 떴다, true);
      const 신고 = await verify('[문제 신고]가 노출된다', await 오류.문제신고.isVisible(), true);
      await verify('"버그 혹은 브라우저 호환성 문제로 이 페이지를 불러올 수 없습니다."와 [문제 신고]가 노출된다', 안내 && 신고, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
