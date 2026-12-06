import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 역할만들기, 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 감사로그화면 } from './pages/action-logs-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-013',
  name: '감사 로그 [동작 별 필터] [역할 생성] 선택 시 그 역할 생성 기록이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 역할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 감사로그화면(page);
  const 이름 = 고유이름('qarole');

  try {
    await test.step('역할 준비 후 감사 로그 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 역할만들기(page, 이름);
      await 화면.열기();
      await verify('감사 로그 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '감사 로그', { blocker: true });
    });

    await test.step('감사 로그 [동작 별 필터] [역할 생성] 선택', async () => {
      await 화면.동작선택('역할 생성');
      await verify('그 역할 생성 기록이 표시된다', await 화면.기록(이름).isVisible(), true);
    });
  } finally {
    await 역할지우기(page, 이름);
  }
});
