import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-015',
  name: '신고 상세 진입 시 조치 영역 [해결로 표시] · [제한] · [정지] · [사용자 지정] 버튼이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만들고 해결한 qa_user2 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;

  try {
    await test.step('신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 신고해결(page, 번호);
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
      const 확인1 = await verify('조치 영역 [해결로 표시] 버튼이 노출되지 않는다', await 상세.조치해결로표시.isVisible(), false);
      const 확인2 = await verify('조치 영역 [제한] 버튼이 노출되지 않는다', await 상세.제한.isVisible(), false);
      const 확인3 = await verify('조치 영역 [정지] 버튼이 노출되지 않는다', await 상세.정지.isVisible(), false);
      const 확인4 = await verify('조치 영역 [사용자 지정] 버튼이 노출되지 않는다', await 상세.사용자지정.isVisible(), false);
      await verify('조치 영역 [해결로 표시] · [제한] · [정지] · [사용자 지정] 버튼이 노출되지 않는다', 확인1 && 확인2 && 확인3 && 확인4, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
