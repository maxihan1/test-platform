import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-005',
  name: '[아이디] 칸에 "qa_user2" 입력 후 [검색] 선택 시 주소에 "username=qa_user2" 가 붙고 목록에 @qa_user2 행이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 계정 목록 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    찾을아이디: z.string().min(1).describe('찾을 계정 아이디 — 서버에 있는 로컬 계정').default('qa_user2'),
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

  await test.step('[아이디] 칸에 "qa_user2" 입력 후 [검색] 선택', async () => {
    await 화면.아이디검색(params.찾을아이디);
    await 화면.틀.제목.waitFor();
    const 주소 = await verify('주소에 "username=qa_user2" 가 붙는다', new URL(page.url()).searchParams.get('username'), params.찾을아이디);
    const 줄 = await verify('목록에 검색한 @qa_user2 행이 표시된다', await 화면.표.줄(`@${params.찾을아이디}`).first().isVisible(), true);
    await verify('주소에 "username=qa_user2" 가 붙고 목록에 @qa_user2 행이 표시된다', 주소 && 줄, true);
  });
});
