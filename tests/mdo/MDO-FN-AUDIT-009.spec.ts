import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';
import { 경고프리셋화면계정 } from './pages/warning-presets-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-009',
  name: '감사 로그에서 그 프리셋 제목으로 찾기 시 경고 프리셋 기록이 감사 로그에 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 경고 프리셋'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그 = new 감사로그화면(page);
  const 프리셋 = new 경고프리셋화면계정(page);
  const 제목 = 고유이름('mdopreset');

  try {
    await test.step('경고 프리셋 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 프리셋.만들기(제목, '자동 테스트 경고 프리셋');
      await verify('만든 경고 프리셋이 목록에 표시된다', await 프리셋.프리셋(제목).isVisible(), true, { blocker: true });
    });

    await test.step('감사 로그에서 그 프리셋 제목으로 찾기', async () => {
      await 로그.열기();
      await verify('경고 프리셋 기록이 감사 로그에 표시되지 않는다', await 로그.기록(new RegExp(제목)).first().isVisible(), false);
    });
  } finally {
    await 프리셋.지우기(제목);
  }
});
