import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-004',
  name: '차단된 이메일 도메인 화면에서 없는 도메인 검색 시 "아무 것도 없습니다!" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 일치하는 이메일 도메인 차단 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는도메인: z.string().min(1).describe('찾을 도메인 — 차단 목록에 없는 도메인').default('no-such-mail.example'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 차단된이메일도메인화면(page);

  await test.step('차단된 이메일 도메인 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.열기();
    await verify('[차단된 이메일 도메인] 제목이 노출된다', ((await 목록.틀.제목.textContent()) ?? '').trim(), '차단된 이메일 도메인', { blocker: true });
  });

  await test.step('차단된 이메일 도메인 화면에서 없는 도메인 검색', async () => {
    await 목록.검색(params.없는도메인);
    await verify('"아무 것도 없습니다!" 문구가 노출된다', await 목록.없음문구.isVisible(), true);
  });
});
