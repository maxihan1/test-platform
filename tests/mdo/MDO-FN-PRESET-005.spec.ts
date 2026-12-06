import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정조치화면 } from './pages/account-action-settings.page.js';
import { 경고프리셋화면 } from './pages/warning-presets.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PRESET-005',
  name: 'qa_user2 조치 취하기 화면 진입 시 [경고 틀 사용하기] 선택 목록에 그 프리셋이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 경고 프리셋'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('조치 화면을 열 계정 아이디 — 서버에 있는 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 프리셋 = new 경고프리셋화면(page);
  const 화면 = new 계정조치화면(page);
  const 제목 = `자동 테스트 프리셋 ${고유이름('p')}`;

  try {
    await test.step('경고 프리셋 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 프리셋.프리셋만들기(제목, '자동 테스트 경고 문구');
    });

    await test.step('qa_user2 조치 취하기 화면 진입', async () => {
      await 화면.열기(await 계정번호찾기(page, params.대상아이디));
      await verify('[경고 틀 사용하기] 선택 상자가 노출된다', await 화면.경고틀선택.isVisible(), true, { blocker: true });
      await verify('[경고 틀 사용하기] 선택 목록에 그 프리셋이 표시된다', (await 화면.경고틀글()).some((글) => 글.startsWith(`${제목} - `)), true);
    });
  } finally {
    await 프리셋.프리셋지우기(제목);
  }
});
