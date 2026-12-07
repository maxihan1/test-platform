import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 확인된승인대기계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-009',
  name: '[대기 중] 목록에서 승인 대기 계정 체크 후 [허가] 선택 시 승인 대기 목록에서 그 계정이 표시되지 않고 계정 상세 로그인 상태가 "제한 없음" 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    로그인상태: z.string().describe('허가 뒤 로그인 상태').default('제한 없음'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('승인 대기 계정 준비 후 [대기 중] 목록 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된승인대기계정만들기(page);
      await 화면.대기목록열기();
      await verify('승인 대기 계정 줄이 노출된다', await 화면.표.줄(`@${계정.아이디}`).isVisible(), true, { blocker: true });
    });

    await test.step('[대기 중] 목록에서 승인 대기 계정 체크 후 [허가] 선택', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 화면.표.줄체크(`@${아이디}`).check();
      await 확인창답하기(page, true);
      await 화면.표.버튼누르기('허가');
      await 화면.대기목록열기();
      await 화면.검색버튼.waitFor();
      const 빠짐 = await verify('승인 대기 목록에서 그 계정이 표시되지 않는다', await 화면.표.줄(`@${아이디}`).count(), 0);
      await 상세.열기(계정?.번호 ?? '');
      const 상태 = await verify('계정 상세 로그인 상태가 "제한 없음" 으로 표시된다', await 상세.로그인상태(), expected.로그인상태);
      await verify('승인 대기 목록에서 그 계정이 표시되지 않고 계정 상세 로그인 상태가 "제한 없음" 으로 표시된다', 빠짐 && 상태, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
