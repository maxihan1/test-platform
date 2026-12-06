import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-011',
  name: '아무 계정도 선택하지 않고 [정지] 선택 시 "아무 것도 선택 되지 않아 어떤 계정도 변경 되지 않았습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 계정 목록 화면'],
  techniques: ['동등 분할'],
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
  });

  await test.step('아무 계정도 선택하지 않고 [정지] 선택', async () => {
    await 확인창답하기(page, true);
    await 화면.표.버튼누르기('정지');
    await 화면.틀.제목.waitFor();
    await verify('"아무 것도 선택 되지 않아 어떤 계정도 변경 되지 않았습니다" 알림이 노출된다', await 화면.틀.알림.글('아무 것도 선택 되지 않아 어떤 계정도 변경 되지 않았습니다').isVisible(), true);
  });
});
