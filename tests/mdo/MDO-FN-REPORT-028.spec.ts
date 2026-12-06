import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-028',
  name: '[참고사항] 입력 후 [참고사항 기재 및 종결] 선택 시 참고사항이 목록에 표시되고 신고 [상태]가 "해결" 로 표시된다',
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
  const 참고사항 = `자동 테스트 참고사항 ${고유이름('n')}`;

  try {
    await test.step('미해결 신고 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 상세.열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
    });

    await test.step('[참고사항] 입력 후 [참고사항 기재 및 종결] 선택', async () => {
      await 상세.참고사항쓰기(참고사항);
      await 상세.누르고이동(상세.참고사항기재및종결);
      await 상세.열기(번호 ?? '');
      const 목록 = await verify('참고사항이 목록에 표시된다', await 상세.참고사항글(참고사항).first().isVisible(), true);
      const 해결 = await verify('신고 [상태]가 "해결" 로 표시된다', await 상세.항목값('상태'), '해결');
      await verify('참고사항이 목록에 표시되고 신고 [상태]가 "해결" 로 표시된다', 목록 && 해결, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
