import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 응답고치기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-021',
  name: '렌더링 오류를 내는 응답 상태에서 [홈] 진입 시 "으악, 안돼!"와 [에러 리포트 복사하기]가 노출된다',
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
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('렌더링 오류를 내는 응답 상태에서 [홈] 진입', async () => {
      풀기 = await 응답고치기(page, (주소, 메서드) => 메서드 === 'GET' && 주소.pathname === '/api/v1/timelines/home', (본문) => (본문 as Record<string, unknown>[]).map((글, 순서) => (순서 === 0 ? { ...글, tags: [null] } : 글)));
      await 홈.목록열기();
      const 떴다 = await 오류.문구('으악, 안돼!').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 제목 = await verify('"으악, 안돼!"가 노출된다', 떴다, true);
      const 복사있음 = await 오류.에러리포트복사.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 복사 = await verify('[에러 리포트 복사하기]가 노출된다', 복사있음, true);
      await verify('"으악, 안돼!"와 [에러 리포트 복사하기]가 노출된다', 제목 && 복사, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
