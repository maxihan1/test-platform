import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 역할변경화면 } from './pages/account-role.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-053',
  name: '그 계정 역할 변경에서 [Owner] 선택 후 [변경 사항을 저장] 선택 시 "당신의 현재 역할보다 높을 수 없습니다" 오류가 노출되고 역할이 저장되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 역할 변경에서 [Owner] 선택 후 [변경 사항을 저장] 선택', async () => {
      const 번호 = 계정?.번호 ?? '';
      const 화면 = new 역할변경화면(page);
      const 주소 = await 상세.역할변경주소();
      await 로그인하기(page, params.adminId, params.adminPassword);
      await 화면.주소열기(주소);
      await 화면.역할저장('Owner');
      const 오류 = await verify('역할 변경 화면에 "당신의 현재 역할보다 높을 수 없습니다" 오류가 노출된다', await 화면.글자('당신의 현재 역할보다 높을 수 없습니다').isVisible(), true);
      await 상세.열기(번호);
      const 그대로 = await verify('역할이 저장되지 않는다', await 상세.정보값('역할', '할당된 역할 없음').isVisible(), true);
      await verify('"당신의 현재 역할보다 높을 수 없습니다" 오류가 노출되고 역할이 저장되지 않는다', 오류 && 그대로, true);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
