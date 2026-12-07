import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드규칙경고화면 } from './pages/dashboard-settings.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-012',
  name: '대시보드 화면 진입 시 서버 규칙 경고가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    규칙수: z.number().describe('서버 규칙 수').default(0),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 목록 = new 서버규칙화면(page);
  const 화면 = new 대시보드규칙경고화면(page);

  await test.step('서버 규칙 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.열기();
    for (const 남은규칙 of (await 목록.규칙글차례()).filter((글) => 글.startsWith('자동 테스트 규칙 '))) await 목록.규칙지우기(남은규칙);
    await 목록.열기();
    await verify('서버 규칙 목록이 0건 표시된다', await 목록.규칙제목들.count(), expected.규칙수, { blocker: true });
  });

  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('서버 규칙 경고가 노출된다', await 화면.규칙경고.isVisible(), true);
  });
});
