import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 역할변경화면 } from './pages/account-role.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-022',
  name: '"qa_user2의 역할 변경" 제목과 첫 항목 [역할 없음]인 역할 선택 목록, [사용자 역할 관리] 링크가 노출된다',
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

  await test.step('[역할 변경] 선택', async () => {
    const 화면 = new 역할변경화면(page);
    await 상세.링크누르기('역할 변경');
    const 제목 = await verify('"qa_user2의 역할 변경" 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), `${params.대상아이디}의 역할 변경`);
    const 첫항목 = await verify('첫 항목 [역할 없음]인 역할 선택 목록이 노출된다', (await 화면.선택지들())[0] ?? '', '역할 없음');
    const 링크 = await verify('[사용자 역할 관리] 링크가 노출된다', await 화면.역할관리링크.isVisible(), true);
    await verify('"qa_user2의 역할 변경" 제목과 첫 항목 [역할 없음]인 역할 선택 목록, [사용자 역할 관리] 링크가 노출된다', 제목 && 첫항목 && 링크, true);
  });
});
