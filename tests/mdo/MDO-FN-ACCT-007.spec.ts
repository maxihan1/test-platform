import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 확인창글받기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-007',
  name: '계정 목록에서 신규 계정 체크 후 [정지] 선택 · 확인 창 수락 시 "확실합니까?" 확인 창이 노출되고 신규 계정의 로그인 상태가 "정지 됨" 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    확인문구: z.string().describe('확인 창 문구').default('확실합니까?'),
    로그인상태: z.string().describe('정지 뒤 로그인 상태').default('정지 됨'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비 후 계정 목록 검색', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 화면.열기(`?origin=local&username=${계정.아이디}`);
      await verify('신규 계정 줄이 노출된다', await 화면.표.줄(`@${계정.아이디}`).isVisible(), true, { blocker: true });
    });

    await test.step('계정 목록에서 신규 계정 체크 후 [정지] 선택 · 확인 창 수락', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 화면.표.줄체크(`@${아이디}`).check();
      const 창 = await 확인창글받기(page, true);
      await 화면.표.버튼누르기('정지');
      await 상세.열기(계정?.번호 ?? '');
      const 창떴다 = await verify('"확실합니까?" 확인 창이 노출된다', 창.글(), expected.확인문구);
      const 정지 = await verify('신규 계정의 로그인 상태가 "정지 됨" 으로 표시된다', await 상세.로그인상태(), expected.로그인상태);
      await verify('"확실합니까?" 확인 창이 노출되고 신규 계정의 로그인 상태가 "정지 됨" 으로 표시된다', 창떴다 && 정지, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
