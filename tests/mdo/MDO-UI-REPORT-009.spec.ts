import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고해결 } from './helpers/admin-api.helper.js';
import { 최근글신고만들기 } from './helpers/report-batch.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-009',
  name: '[게시물 (1)] 접이식과 체크박스 · [신고에 더 추가하기] · [신고에서 제거] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 게시물 1건이 든 케이스가 만든 qa_user2 미해결 신고 상세'],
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
      번호 = await 최근글신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
      const 접이식 = await verify('[게시물 (1)] 접이식이 노출된다', await 상세.글자('게시물 (1)').isVisible(), true);
      const 체크 = await verify('게시물 체크박스가 노출된다', await 상세.게시물체크박스.first().isVisible(), true);
      const 추가 = await verify('[신고에 더 추가하기] 가 노출된다', await 상세.신고에더추가하기.isVisible(), true);
      const 제거 = await verify('[신고에서 제거] 가 노출된다', await 상세.신고에서제거.isVisible(), true);
      await verify('[게시물 (1)] 접이식과 체크박스 · [신고에 더 추가하기] · [신고에서 제거] 가 노출된다', 접이식 && 체크 && 추가 && 제거, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
