import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-021',
  name: '참고사항 줄에 [삭제] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고 상세 · 참고사항 1건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  const 참고사항 = `참고 ${고유이름('rfn')}`;
  let 번호: string | undefined;

  try {
    await test.step('참고사항 1건이 있는 미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await 상세.참고사항쓰기(참고사항);
      await 상세.참고사항추가누르기();
      await verify('케이스가 남긴 참고사항이 노출된다', await 상세.참고사항글(참고사항).isVisible(), true, { blocker: true });
    });

    await test.step('신고 상세 진입', async () => {
      await 상세.열기(번호 ?? '');
      await 상세.참고사항뜰때까지(참고사항);
      await verify('참고사항 줄에 [삭제] 링크가 노출된다', await 상세.첫참고사항삭제링크().isVisible(), true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
