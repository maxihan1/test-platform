import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고처리화면 } from './pages/report-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-027',
  name: '그 신고 상세에서 [해결로 표시] 선택 시 "신고를 잘 해결했습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    신고대상: z.string().min(1).describe('신고할 계정 아이디 — 역할 없는 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    알림문구: z.string().describe('신고 해결 알림 문구').default('신고를 잘 해결했습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 신고처리화면(page);
  let 번호: string | undefined;
  let 해결함 = false;

  try {
    await test.step('qa_user2 미해결 신고 준비 후 신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, params.신고대상);
      await 로그인하기(page, params.modId, params.modPassword);
      await 화면.열기(번호);
      await verify('신고 상세 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('그 신고 상세에서 [해결로 표시] 선택', async () => {
      await 화면.해결로표시선택();
      해결함 = await verify('"신고를 잘 해결했습니다!" 알림이 노출된다', await 화면.틀.알림.글(expected.알림문구).isVisible(), true);
    });
  } finally {
    if (번호 !== undefined && !해결함) {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 신고해결(page, 번호);
    }
  }
});
