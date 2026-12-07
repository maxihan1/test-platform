import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-005',
  name: '그 신고 줄 선택 시 "/admin/reports/<번호>" 에 "신고 #" 로 시작하는 제목이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 qa_user2 미해결 신고'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면(page);
  const 메모 = `자동 테스트 신고 ${고유이름('r')}`;
  let 번호: string | undefined;

  try {
    await test.step('미해결 신고 생성 후 신고 목록 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2', 메모);
      await 화면.열기();
      await verify('케이스가 만든 신고 줄이 노출된다', await 화면.신고줄(메모).first().isVisible(), true, { blocker: true });
    });

    await test.step('그 신고 줄 선택', async () => {
      await 화면.신고줄선택(메모);
      const 주소 = await verify('"/admin/reports/<번호>" 화면으로 이동한다', new URL(page.url()).pathname, `/admin/reports/${번호 ?? ''}`);
      const 제목 = await verify('"신고 #" 로 시작하는 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim().startsWith('신고 #'), true);
      await verify('"/admin/reports/<번호>" 에 "신고 #" 로 시작하는 제목이 노출된다', 주소 && 제목, true);
    });
  } finally {
    if (번호 !== undefined) await 신고해결(page, 번호);
  }
});
