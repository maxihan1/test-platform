import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 대시보드500걸기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ERROR-011',
  name: '"/admin/dashboard" 주소 진입 시 "We\'re sorry, but something went wrong on our end." 문구가 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태 · 대시보드 응답 500 모킹'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    문구: z.string().describe('서버 오류 화면 문구').default("We're sorry, but something went wrong on our end."),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('대시보드 응답 500 모킹', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('대시보드 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '대시보드', { blocker: true });
      풀기 = await 대시보드500걸기(page);
    });

    await test.step('"/admin/dashboard" 주소 진입', async () => {
      await 화면.응답만열기();
      await verify(`"We're sorry, but something went wrong on our end." 문구가 노출된다`, await 화면.글자(expected.문구).isVisible(), true);
    });
  } finally {
    if (풀기 !== undefined) await 풀기();
  }
});
