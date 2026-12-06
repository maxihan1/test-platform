import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고조치확인화면 } from './pages/report-action.page.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-017',
  name: '원래 신고 상세 화면으로 돌아온다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 신고 조치 확인 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;
  const 확인화면 = new 신고조치확인화면(page);

  try {
    await test.step('신고 조치 확인 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await 상세.누르고이동(상세.제한);
      await 확인화면.그려질때까지();
      await verify('[확정] 버튼이 노출된다', await 확인화면.확정.isVisible(), true, { blocker: true });
    });

    await test.step('[취소] 선택', async () => {
      await 확인화면.취소누르기();
      await 상세.틀.제목.waitFor();
      await verify('원래 신고 상세 화면으로 돌아온다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호 ?? ''}`);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
