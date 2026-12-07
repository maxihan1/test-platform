import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-007',
  name: 'qa_user2 계정 상세 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 계정 목록 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 줄이 있는 계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(`?origin=local&username=${params.대상아이디}`);
    await verify('qa_user2 계정 이름 링크가 노출된다', await 화면.계정링크(params.대상아이디).isVisible(), true, { blocker: true });
  });

  await test.step('qa_user2 행의 계정 이름 선택', async () => {
    await 화면.계정열기(params.대상아이디);
    await verify('qa_user2 계정 상세 화면으로 이동한다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디);
  });
});
