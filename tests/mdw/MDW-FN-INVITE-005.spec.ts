import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자계정되돌리기, 관리자계정조치 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 초대받은화면 } from './pages/invite.page.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-INVITE-005',
  name: '관리자가 qa_user2 를 정지한 뒤 비로그인으로 초대 링크 진입 시 초대 안내가 노출되지 않는다',
  precondition: ['두 번째 사용자가 만든 초대 링크'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대받은화면(page);
  const 사용자명 = (params.user2Id ?? '').split('@')[0] ?? '';
  let 링크 = '';
  let 정지함 = false;

  try {
    await test.step('두 번째 사용자 초대 링크 만들기', async () => {
      const 창 = await 다른계정새창(page, params.user2Id, params.user2Password);
      try {
        const 초대 = new 초대화면(창);
        await 초대.열기();
        링크 = await 초대.새초대만들기();
      } finally {
        await 창.context().close();
      }
      await verify('초대 링크가 만들어진다', 링크.includes('/invite/'), true, { blocker: true });
    });

    await test.step('관리자가 qa_user2 를 정지한 뒤 비로그인으로 초대 링크 진입', async () => {
      await 관리자계정조치(page, params.adminId, params.adminPassword, 사용자명, 'suspend');
      정지함 = true;
      await 한국어화면(page);
      await 화면.열기(링크);
      await verify('초대 안내가 노출되지 않는다', await 화면.문구('님이 마스토돈 서버에 초대했습니다!').isVisible(), false);
    });
  } finally {
    if (정지함) await 관리자계정되돌리기(page, params.adminId, params.adminPassword, 사용자명);
    if (링크) {
      const 창 = await 다른계정새창(page, params.user2Id, params.user2Password);
      try {
        const 초대 = new 초대화면(창);
        await 초대.열기();
        if (await 초대.줄비활성화(링크).isVisible()) await 초대.초대비활성화(링크);
      } finally {
        await 창.context().close();
      }
    }
  }
});
