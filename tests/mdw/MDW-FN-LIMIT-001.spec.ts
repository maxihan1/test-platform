import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-001',
  name: '429 응답 상태에서 [홈] 목록 불러오기 시 "빈도 제한됨" 알림과 "에 다시 시도해 주세요." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태', '홈 목록 429 응답 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 웹.홈열기();
      await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('429 응답 상태에서 [홈] 목록 불러오기', async () => {
      풀기 = await 응답바꾸기(page, (주소) => /^\/api\/v1\/timelines\/home$/.test(주소.pathname), { 상태: 429, json: { error: 'Too many requests' }, 머리: { 'x-ratelimit-reset': new Date(Date.now() + 5 * 60 * 1000).toISOString() } });
      await 웹.홈열기();
      const 떴다 = await 웹.알림띠('빈도 제한됨').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 알림 = await verify('"빈도 제한됨" 알림이 노출된다', 떴다, true);
      const 문구 = await verify('"에 다시 시도해 주세요." 문구가 노출된다', await 웹.알림띠('에 다시 시도해 주세요.').isVisible(), true);
      await verify('"빈도 제한됨" 알림과 "에 다시 시도해 주세요." 문구가 노출된다', 알림 && 문구, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
