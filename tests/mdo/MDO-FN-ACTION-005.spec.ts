import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 신고상세화면계정 } from './pages/report-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-005',
  name: '[사용자 지정] 선택 시 [신고된 게시물을 이메일에 포함] 체크박스가 체크된 채 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고상세화면계정(page);
  const 조치 = new 조치화면(page);
  let 신고번호 = '';

  try {
    await test.step('미해결 신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      신고번호 = await 신고만들기(page, params.대상아이디);
      await 신고.열기(신고번호);
      await verify('[사용자 지정] 링크가 노출된다', await 신고.사용자지정.isVisible(), true, { blocker: true });
    });

    await test.step('[사용자 지정] 선택', async () => {
      await 신고.사용자지정누르기();
      await verify('[신고된 게시물을 이메일에 포함] 체크박스가 체크된 채 노출된다', await 조치.신고글포함.isChecked(), true);
    });
  } finally {
    if (신고번호 !== '') await 신고해결(page, 신고번호).catch(() => undefined);
  }
});
