import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-004',
  name: '계정 목록 화면에서 전체 선택 체크박스 체크 시 "현재 페이지에서 40개의 항목이 선택되었습니다" 문구와 "검색에 잡힌" 으로 시작하는 전체 선택 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 로컬 계정 41건 이상'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    선택안내: z.string().describe('전체 선택 뒤 안내 문구').default('현재 페이지에서 40개의 항목이 선택되었습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('다음 페이지 링크가 노출된다', await 화면.다음쪽.isVisible(), true, { blocker: true });
  });

  await test.step('계정 목록 화면에서 전체 선택 체크박스 체크', async () => {
    await 화면.표.전체선택.check();
    const 안내 = await verify('"현재 페이지에서 40개의 항목이 선택되었습니다" 문구가 노출된다', await 화면.선택안내글(), expected.선택안내.replace(/\s+/g, ''));
    await 화면.선택안내.waitFor();
    const 링크 = await verify('"검색에 잡힌" 으로 시작하는 전체 선택 링크가 노출된다', await 화면.전체선택링크.isVisible(), true);
    await verify('"현재 페이지에서 40개의 항목이 선택되었습니다" 문구와 "검색에 잡힌" 으로 시작하는 전체 선택 링크가 노출된다', 안내 && 링크, true);
  });
});
