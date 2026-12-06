import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 역할만들기, 역할지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름, 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';
import { 역할수정화면 } from './pages/role-edit.page.js';
import { 역할목록화면 } from './pages/roles.page.js';
import { 역할변경화면 } from './pages/user-role-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-012',
  name: '그 역할 수정 화면에서 [삭제] 선택 시 역할이 목록에서 없어지고 그 계정 [역할] 줄이 "할당된 역할 없음" 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 역할을 준 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    역할없음: z.string().describe('역할이 없을 때 [역할] 줄 문구').default('할당된 역할 없음'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 목록 = new 역할목록화면(page);
  const 수정 = new 역할수정화면(page);
  const 상세 = new 계정상세화면(page);
  const 역할변경 = new 역할변경화면(page);
  const 이름 = 고유이름('qarole');
  let 계정: 만든계정 | undefined;

  try {
    await test.step('역할과 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 역할만들기(page, 이름);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      const 사용자번호 = (await 상세.역할변경주소()).split('/')[3] ?? '';
      await 역할변경.열기(사용자번호);
      await 역할변경.역할주기(이름);
    });

    await test.step('계정에 준 역할 확인', async () => {
      await 상세.열기(계정?.번호 ?? '');
      await verify('그 계정 [역할] 줄에 케이스가 만든 역할이 표시된다', await 상세.역할글(), 이름, { blocker: true });
    });

    await test.step('그 역할 수정 화면에서 [삭제] 선택', async () => {
      await 목록.열기();
      await 목록.수정열기(이름);
      await 수정.삭제();
      const 없어짐 = await verify('역할이 목록에서 없어진다', await 목록.역할링크(이름).isVisible(), false);
      await 상세.열기(계정?.번호 ?? '');
      const 역할없음 = await verify('그 계정 [역할] 줄이 "할당된 역할 없음" 으로 표시된다', await 상세.역할글(), expected.역할없음);
      await verify('역할이 목록에서 없어지고 그 계정 [역할] 줄이 "할당된 역할 없음" 으로 표시된다', 없어짐 && 역할없음, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
    await 역할지우기(page, 이름);
  }
});
