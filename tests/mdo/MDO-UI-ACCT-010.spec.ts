import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-010',
  name: '이 계정으로 필터된 감사 로그 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 상세 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });

  });

  await test.step('[로그인 상태] 카운터 선택', async () => {
    const 번호 = 상세.번호();
    await 상세.카운터누르기('로그인 상태');
    const 화면 = new 감사로그화면(page);
    const 경로 = await verify('감사 로그 화면으로 이동한다', new URL(page.url()).pathname, '/admin/action_logs');
    const 대상 = await verify('이 계정으로 필터된다', 화면.대상번호(), 번호);
    await verify('이 계정으로 필터된 감사 로그 화면으로 이동한다', 경로 && 대상, true);
  });
});
