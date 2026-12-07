import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-005',
  name: '[로그인 상태] 카운터 선택 시 감사 로그가 qa_user2 대상으로 필터된 채 노출된다',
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
  const 로그 = new 감사로그화면(page);
  let 번호 = '';

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, params.대상아이디);
    await 상세.열기(번호);
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
  });

  await test.step('[로그인 상태] 카운터 선택', async () => {
    await 상세.카운터누르기('로그인 상태');
    const 제목 = await verify('감사 로그가 노출된다', (await 로그.틀.제목.innerText()).trim(), '감사 로그');
    const 대상 = await verify('qa_user2 대상으로 필터된다', 로그.대상번호(), 번호);
    await verify('감사 로그가 qa_user2 대상으로 필터된 채 노출된다', 제목 && 대상, true);
  });
});
