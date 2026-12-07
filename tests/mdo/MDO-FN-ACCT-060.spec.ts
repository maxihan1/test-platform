import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';
import { 신고상세화면계정 } from './pages/report-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-060',
  name: '게시물 1건 체크 후 [신고] 선택 시 새 신고 상세 화면에 선택한 게시물이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 게시물 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정게시물화면(page);
  const 신고 = new 신고상세화면계정(page);
  let 신고번호 = '';

  try {
    await test.step('qa_user2 계정 게시물 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기(await 계정번호찾기(page, params.대상아이디));
      await 화면.그려질때까지();
      await verify('[신고] 버튼이 노출된다', await 화면.표.버튼('신고').isVisible(), true, { blocker: true });
    });

    await test.step('게시물 1건 체크 후 [신고] 선택', async () => {
      const 글 = await 화면.첫글체크();
      await 확인창답하기(page, true);
      await 화면.신고누르기();
      신고번호 = 신고.번호();
      const 새신고 = await verify('새 신고 상세 화면이 노출된다', 신고번호 !== '', true);
      const 보임 = await verify('선택한 게시물이 표시된다', await 신고.글자(글.slice(0, 20)).isVisible(), true);
      await verify('새 신고 상세 화면에 선택한 게시물이 표시된다', 새신고 && 보임, true);
    });
  } finally {
    if (신고번호 !== '') await 신고해결(page, 신고번호).catch(() => undefined);
  }
});
