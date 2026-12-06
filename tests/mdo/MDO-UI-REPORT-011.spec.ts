import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-011',
  name: '[참고사항] 입력칸과 [참고사항 추가] · [참고사항 기재 및 종결] 버튼이 노출된다',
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
    await test.step('신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
      const 확인1 = await verify('[참고사항] 입력칸이 노출된다', await 상세.참고사항칸.isVisible(), true);
      const 확인2 = await verify('[참고사항 추가] 버튼이 노출된다', await 상세.참고사항추가.isVisible(), true);
      const 확인3 = await verify('[참고사항 기재 및 종결] 버튼이 노출된다', await 상세.참고사항기재및종결.isVisible(), true);
      await verify('[참고사항] 입력칸과 [참고사항 추가] · [참고사항 기재 및 종결] 버튼이 노출된다', 확인1 && 확인2 && 확인3, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
