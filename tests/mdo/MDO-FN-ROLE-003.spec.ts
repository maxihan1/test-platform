import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-003',
  name: '[이름]을 비우고 저장 시 역할이 만들어지지 않고 [이름] 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 역할 추가 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 역할추가화면(page);
  let 이름 = '';

  try {
    await test.step('역할 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    });

    await test.step('[이름]을 비우고 저장', async () => {
      await 화면.이름칸.fill('');
      await 화면.저장();
      const 안만듦 = await verify('역할이 만들어지지 않는다', (await 화면.틀.제목.innerText()).trim(), '역할 추가');
      const 오류 = await verify('[이름] 오류가 노출된다', await 화면.이름칸.getAttribute('aria-invalid'), 'true');
      await verify('역할이 만들어지지 않고 [이름] 오류가 노출된다', 안만듦 && 오류, true);
    });
  } finally {
      if (이름 !== '') await 역할지우기(page, 이름);
  }
});
