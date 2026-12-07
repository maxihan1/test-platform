import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';
import { 서버규칙화면 } from './pages/rules-reports-fed.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-009',
  name: '신고 상세 진입 시 [콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택지가 비활성화된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 0건 · 케이스가 만든 qa_user2 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 신고상세화면(page);
  let 번호: string | undefined;
  const 규칙 = new 서버규칙화면(page);

  try {
    await test.step('신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2');
      await 규칙.열기();
      await verify('서버 규칙 0건이 표시된다', await 규칙.없음문구.isVisible(), true, { blocker: true });
      await 상세.서버정보까지열기(번호);
      await verify('신고 상세 제목이 노출된다', ((await 상세.틀.제목.textContent()) ?? '').trim(), `신고 #${번호}`, { blocker: true });
      await verify('[콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택지가 비활성화된다', await 상세.카테고리꺼짐('콘텐츠가 한 개 이상의 서버 규칙을 위반합니다'), true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
