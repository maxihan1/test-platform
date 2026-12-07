import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-013',
  name: '계정 목록에서 그 계정 검색 시 이메일 미확인 계정 행이 흐리게 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 이메일 미확인 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  let 계정: 만든계정 | undefined;
  let 보통색 = '';

  try {
    await test.step('이메일 미확인 계정 준비 후 qa_user2 줄 색 확인', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 화면.열기(`?origin=local&username=${params.대상아이디}`);
      await verify('qa_user2 줄이 노출된다', await 화면.계정링크(params.대상아이디).isVisible(), true, { blocker: true });
      보통색 = await 화면.계정글자색(params.대상아이디);
    });

    await test.step('계정 목록에서 그 계정 검색', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 화면.아이디검색(아이디);
      await 화면.계정링크(아이디).waitFor();
      await verify('이메일 미확인 계정 행이 흐리게 표시된다', (await 화면.계정글자색(아이디)) !== 보통색, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
