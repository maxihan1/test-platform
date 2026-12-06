import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 신고상세화면 } from './pages/report-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-REPORT-008',
  name: '[카테고리]에 [기타] · [스팸] · [법적인 문제] · [콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택지가 노출된다',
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
      const 확인1 = await verify('[기타] 선택지가 노출된다', await 상세.카테고리('기타').isVisible(), true);
      const 확인2 = await verify('[스팸] 선택지가 노출된다', await 상세.카테고리('스팸').isVisible(), true);
      const 확인3 = await verify('[법적인 문제] 선택지가 노출된다', await 상세.카테고리('법적인 문제').isVisible(), true);
      const 확인4 = await verify('[콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택지가 노출된다', await 상세.카테고리('콘텐츠가 한 개 이상의 서버 규칙을 위반합니다').isVisible(), true);
      await verify('[카테고리]에 [기타] · [스팸] · [법적인 문제] · [콘텐츠가 한 개 이상의 서버 규칙을 위반합니다] 선택지가 노출된다', 확인1 && 확인2 && 확인3 && 확인4, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
