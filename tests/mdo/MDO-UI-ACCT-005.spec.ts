import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-005',
  name: '목록 도구 줄에 전체 선택 체크박스와 [정지] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    const 체크 = await verify('목록 도구 줄에 전체 선택 체크박스가 노출된다', await 화면.표.전체선택.isVisible(), true);
    const 정지 = await verify('목록 도구 줄에 [정지] 링크가 노출된다', await 화면.표.버튼('정지').isVisible(), true);
    await verify('목록 도구 줄에 전체 선택 체크박스와 [정지] 링크가 노출된다', 체크 && 정지, true);
  });
});
