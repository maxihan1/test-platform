import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 이메일바꾸기화면 } from './pages/account-email.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-052',
  name: 'qa_user2 이메일 바꾸기 주소 진입 시 사용자 접근 관리 권한 없는 Moderator 에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);
  const 상세 = new 계정상세화면(page);
  const 이메일 = new 이메일바꾸기화면(page);
  let 번호 = '';

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기(`?origin=local&username=${params.대상아이디}`);
    await 화면.계정열기(params.대상아이디);
    번호 = 상세.번호();
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
  });

  await test.step('qa_user2 이메일 바꾸기 주소 진입', async () => {
    await verify('사용자 접근 관리 권한 없는 Moderator 에게 403 화면이 노출된다', await 이메일.주소열기(번호), expected.응답코드);
  });
});
