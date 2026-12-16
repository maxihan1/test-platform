import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-016',
  name: 'qa_admin 조치 취하기 주소 진입 후 [제한] 선택 · [조치 취하기] 선택 시 우선순위가 높은 계정이라 403 화면이 노출된다',
  platforms: ['desktop'],
  precondition: ['Moderator 계정 로그인 상태 · Owner 계정 qa_admin'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    높은계정: z.string().min(1).describe('Owner 역할 계정 아이디 — Moderator 보다 우선순위가 높은 계정').default('qa_admin'),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);
  const 상세 = new 계정상세화면(page);
  const 조치 = new 조치화면(page);
  let 번호 = '';

  await test.step('qa_admin 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기(`?origin=local&username=${params.높은계정}`);
    await 화면.계정열기(params.높은계정);
    번호 = 상세.번호();
    await verify('qa_admin 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.높은계정, { blocker: true });
  });

  await test.step('qa_admin 조치 취하기 주소 진입 후 [제한] 선택 · [조치 취하기] 선택', async () => {
    await 조치.주소열기(번호);
    await 조치.유형고르기('제한');
    const [응답] = await Promise.all([page.waitForResponse((r) => r.request().method() === 'POST' && r.request().isNavigationRequest()), 조치.조치취하기.click()]);
    await verify('우선순위가 높은 계정이라 403 화면이 노출된다', 응답.status(), expected.응답코드);
  });
});
