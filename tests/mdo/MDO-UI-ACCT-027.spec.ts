import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 확인창글받기 } from './helpers/account-prep.helper.js';
import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-027',
  name: '계정 상세 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정 상세 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    확인문구: z.string().describe('확인 창 문구').default('확실합니까?'),
    목록경로: z.string().describe('[계정] 목록 화면 경로').default('/admin/accounts'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 상세 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('신규 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('[고인의 계정으로 전환] 선택', async () => {
      const 창 = await 확인창글받기(page, false);
      await 상세.조치만누르기('고인의 계정으로 전환');
      await 상세.틀.제목.waitFor();
      await verify('고인 전환 "확실합니까?" 확인 창이 노출된다', 창.글(), expected.확인문구);
    });

    await test.step('[신원 확인] 선택', async () => {
      await 상세.열기(계정?.번호 ?? '');
      const 창 = await 확인창글받기(page, false);
      await 상세.조치누르기('신원 확인');
      await verify('확인 창 없이 [계정] 목록 화면으로 이동한다', 창.글() === '' && 상세.경로() === expected.목록경로, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
