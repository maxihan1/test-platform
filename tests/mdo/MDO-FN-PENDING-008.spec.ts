import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';
import { 가입화면계정 } from './pages/signup-accounts.page.js';
import { 사용자명규칙화면계정 } from './pages/username-blocks-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PENDING-008',
  name: '규칙 단어가 든 아이디로 가입 시 그 계정이 계정 목록 [대기 중] 목록에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · "승인을 통한 가입 허용" 사용자명 규칙'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  const 규칙 = new 사용자명규칙화면계정(page);
  const 단어 = 고유이름('mdow');
  const 아이디 = `${단어}a`;

  try {
    await test.step('"승인을 통한 가입 허용" 사용자명 규칙 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 규칙.승인규칙만들기(단어);
      await verify('만든 사용자명 규칙이 목록에 표시된다', await 규칙.표.줄(단어).isVisible(), true, { blocker: true });
    });

    await test.step('규칙 단어가 든 아이디로 가입', async () => {
      const 창 = await 새창열기(page);
      try {
        const 가입 = new 가입화면계정(창);
        await 가입.열기();
        await 가입.가입하기(아이디, `${아이디}@maxihan.com`, `Mdo-${아이디}-9!`);
      } finally {
        await 창.context().close();
      }
      await 화면.대기목록열기();
      await verify('그 계정이 계정 목록 [대기 중] 목록에 표시된다', await 화면.표.줄(`@${아이디}`).isVisible(), true);
    });
  } finally {
    await 규칙.지우기(단어);
    const 번호 = await 계정번호찾기(page, 아이디).catch(() => null);
    if (번호 !== null) await 계정지우기(page, 번호);
  }
});
