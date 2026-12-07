import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';
import { 가입설정화면계정 } from './pages/settings-registrations-accounts.page.js';
import { 가입화면계정 } from './pages/signup-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PENDING-001',
  name: '신규 아이디로 가입 시 그 계정이 계정 목록 [대기 중] 목록에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 가입 방식 "가입하려면 승인이 필요함" 으로 변경'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  const 설정 = new 가입설정화면계정(page);
  const 아이디 = 고유이름('mdo');

  try {
    await test.step('가입 방식 "가입하려면 승인이 필요함" 으로 변경', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 설정.바꾸기('가입하려면 승인이 필요함', false);
      await verify('가입 방식이 "가입하려면 승인이 필요함" 으로 선택된다', await 설정.선택된방식(), '가입하려면 승인이 필요함', { blocker: true });
    });

    await test.step('신규 아이디로 가입', async () => {
      const 창 = await 새창열기(page);
      try {
        const 가입 = new 가입화면계정(창);
        await 가입.열기();
        await 가입.가입하기(아이디, `${아이디}@maxihan.com`, `Mdo-${아이디}-9!`);
      } finally {
        await 창.context().close();
        await 설정.바꾸기('누구나 가입 할 수 있음', false);
      }
      await 화면.대기목록열기();
      await verify('그 계정이 계정 목록 [대기 중] 목록에 표시된다', await 화면.표.줄(`@${아이디}`).isVisible(), true);
    });
  } finally {
    await 설정.바꾸기('누구나 가입 할 수 있음', false);
    const 번호 = await 계정번호찾기(page, 아이디).catch(() => null);
    if (번호 !== null) await 계정지우기(page, 번호);
  }
});
