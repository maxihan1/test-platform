import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 역할변경화면 } from './pages/account-role.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-055',
  name: '그 계정 역할 변경 주소 진입 시 역할 관리 권한 없는 Moderator 에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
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

    await test.step('그 계정 역할 변경 주소 진입', async () => {
      const 화면 = new 역할변경화면(page);
      const 주소 = await 상세.역할변경주소();
      await 로그인하기(page, params.modId, params.modPassword);
      await verify('역할 관리 권한 없는 Moderator 에게 403 화면이 노출된다', await 화면.주소열기(주소), expected.응답코드);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
