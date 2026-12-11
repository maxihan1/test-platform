import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정조치화면 } from './pages/account-action-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-013',
  name: 'qa_admin 계정 조치 취하기 주소 진입 후 [제한] 선택 · [조치 취하기] 선택 시 403 화면이 노출된다',
  platforms: ['desktop'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정조치화면(page);
  let 번호 = '';

  await test.step('대상 계정 번호 조회', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, 'qa_admin');
    await verify('대상 계정 번호가 조회된다', /^\d+$/.test(번호), true, { blocker: true });
  });

  await test.step('qa_admin 계정 조치 취하기 주소 진입 후 [제한] 선택 · [조치 취하기] 선택', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기(번호, 'none');
    await 화면.조치('제한').check();
    await Promise.all([page.waitForEvent('load'), 화면.조치취하기버튼.click()]);
    await verify('403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
