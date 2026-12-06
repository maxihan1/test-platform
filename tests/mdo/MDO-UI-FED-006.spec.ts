import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단만들기, 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 서버상세화면 } from './pages/instance-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-006',
  name: '보관된 계정 · 팔로워 · 팔로우 · 보관된 게시물 · 미디어 · 신고 통계가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 서버상세화면(page);
  const 도메인 = `${고유이름('rf')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('그 도메인 서버 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 도메인차단만들기(page, 도메인);
      await 상세.통계까지열기(도메인);
      await verify('그 도메인 서버 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), 도메인, { blocker: true });
      const 확인1 = await verify('보관된 계정 통계가 노출된다', await 상세.보관된계정.isVisible(), true);
      const 확인2 = await verify('팔로워 통계가 노출된다', await 상세.팔로워.isVisible(), true);
      const 확인3 = await verify('팔로우 통계가 노출된다', await 상세.팔로우.isVisible(), true);
      const 확인4 = await verify('보관된 게시물 통계가 노출된다', await 상세.보관된게시물.isVisible(), true);
      const 확인5 = await verify('미디어 통계가 노출된다', await 상세.미디어.isVisible(), true);
      const 확인6 = await verify('신고 통계가 노출된다', await 상세.신고.isVisible(), true);
      await verify('보관된 계정 · 팔로워 · 팔로우 · 보관된 게시물 · 미디어 · 신고 통계가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6, true);
    });
  } finally {
    차단번호 = await 도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
