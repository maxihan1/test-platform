import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 확인창글받기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-035',
  name: '그 계정 상세에서 [암호 초기화] 선택 · 확인 창 수락 시 "확실합니까?" 확인 창이 노출되고 계정 상세로 돌아온다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    확인문구: z.string().describe('확인 창 문구').default('확실합니까?'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세에서 [암호 초기화] 선택 · 확인 창 수락', async () => {
      const 번호 = 계정?.번호 ?? '';
      const 창 = await 확인창글받기(page, true);
      await 상세.조치누르기('암호 초기화');
      const 창떴다 = await verify('"확실합니까?" 확인 창이 노출된다', 창.글(), expected.확인문구);
      const 돌아옴 = await verify('계정 상세로 돌아온다', 상세.번호(), 번호);
      await verify('"확실합니까?" 확인 창이 노출되고 계정 상세로 돌아온다', 창떴다 && 돌아옴, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
