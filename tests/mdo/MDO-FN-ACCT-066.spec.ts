import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새창로그인, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import type { 만든계정 } from './helpers/signup.helper.js';
import { 이단계인증켜기 } from './helpers/two-factor.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-066',
  name: '2단계 인증을 켠 계정 상세 [2단계 인증을 비활성화] 선택 시 [보안] 줄이 "암호와 2단계 인증"에서 "암호만"으로 변경된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태', '2단계 인증을 켠 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('2단계 인증을 켠 신규 로컬 계정 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      const 창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      try {
        await 이단계인증켜기(창, 계정.암호);
      } finally {
        await 창.context().close();
      }
      await 상세.열기(계정.번호);
      await verify('[보안] 줄에 "암호와 2단계 인증"이 표시된다', await 상세.정보값('보안', '암호와 2단계 인증').isVisible(), true, { blocker: true });
    });

    await test.step('[2단계 인증을 비활성화] 선택', async () => {
      await 상세.조치누르기('2단계 인증을 비활성화');
      await verify('[보안] 줄이 "암호와 2단계 인증"에서 "암호만"으로 변경된다', await 상세.정보값('보안', '암호만').isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
