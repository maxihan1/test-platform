import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-026',
  name: '제목 오른쪽 [해결로 표시] 선택 시 신고 목록으로 이동하고 "신고를 잘 해결했습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고 상세'],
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
    await test.step('미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('제목 오른쪽 [해결로 표시] 선택', async () => {
      await 상세.누르고이동(상세.해결로표시);
      const 목록 = await verify('신고 목록으로 이동한다', ((await 상세.틀.제목.textContent()) ?? '').trim(), '신고');
      const 알림 = await verify('해결 완료 알림 "신고를 잘 해결했습니다!" 가 노출된다', await 상세.틀.알림.글('신고를 잘 해결했습니다!').isVisible(), true);
      await verify('신고 목록으로 이동하고 "신고를 잘 해결했습니다!" 알림이 노출된다', 목록 && 알림, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
