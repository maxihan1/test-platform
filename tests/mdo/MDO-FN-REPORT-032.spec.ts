import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-032',
  name: '"참고사항"을 비우고 [참고사항 추가] 선택 시 입력한 신고 참고사항이 만들어지지 않고 안내 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 미해결 신고 상세 화면'],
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

    await test.step('"참고사항"을 비우고 [참고사항 추가] 선택', async () => {
      await 상세.참고사항쓰기('');
      await 상세.참고사항추가누르기();
      const 안내 = await verify('안내 문구가 노출된다', await 상세.틀.알림.오류.isVisible(), true);
      await 상세.열기(번호 ?? '');
      const 안만듦 = await verify('입력한 신고 참고사항이 만들어지지 않는다', await 상세.참고사항삭제링크들().count(), 0);
      await verify('입력한 신고 참고사항이 만들어지지 않고 안내 문구가 노출된다', 안내 && 안만듦, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
