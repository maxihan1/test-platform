import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-006',
  name: '[이메일] 칸에 "%@maxihan.com" 입력 후 [검색] 선택 시 목록에 @qa_user2 행이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 계정 목록 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    이메일검색어: z.string().min(1).describe('이메일 검색어 — qa_user2 이메일과 맞는 % 꼴').default('%@maxihan.com'),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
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

  await test.step('[이메일] 칸에 "%@maxihan.com" 입력 후 [검색] 선택', async () => {
    await 화면.이메일검색(params.이메일검색어);
    const 도메인 = params.이메일검색어.replace(/^.*@/, '');
    const 줄글들 = await 화면.줄글들();
    await verify('검색 결과가 1줄 이상 표시된다', 줄글들.length > 0, true);
    await verify('검색 결과 줄의 이메일 도메인이 모두 검색한 도메인이다', 줄글들.every((글) => 글.includes(도메인)), true);
    await verify('목록에 @qa_user2 행이 표시된다', await 화면.끝쪽부터찾기(`@${params.대상아이디}`, 5), true);
  });
});
