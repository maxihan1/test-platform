import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-035',
  name: '[참고사항 추가] 선택 후 뒤로 가기 시 입력한 신고 참고사항이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 미해결 신고 상세 화면 · 신규 참고사항 입력'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;
  const 참고사항 = `자동 테스트 참고사항 ${고유이름('n')}`;

  try {
    await test.step('미해결 신고 생성 후 신규 참고사항 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
      await 상세.참고사항쓰기(참고사항);
    });

    await test.step('[참고사항 추가] 선택 후 뒤로 가기', async () => {
      await 상세.참고사항추가후뒤로가기();
      await 상세.열기(번호 ?? '');
      await verify('입력한 신고 참고사항이 두 번 처리되지 않고 1건만 남는다', await 상세.참고사항글(참고사항).count(), 1);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
