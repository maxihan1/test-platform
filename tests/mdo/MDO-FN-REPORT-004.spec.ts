import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 신고목록화면 } from './pages/reports.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-REPORT-004',
  name: '신고 목록에서 [해결] 선택 시 해결한 신고 줄이 표시되고 [미해결] 목록에는 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만들고 해결한 qa_user2 신고'],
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
  let 해결함 = false;

  try {
    await test.step('해결한 신고 생성 후 신고 목록 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      번호 = await 신고만들기(page, 'qa_user2', 메모);
      await 신고해결(page, 번호);
      해결함 = true;
      await 화면.열기();
      await verify('[신고] 목록 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '신고', { blocker: true });
    });

    await test.step('신고 목록에서 [해결] 선택', async () => {
      await 화면.해결목록선택();
      const 해결목록 = await verify('해결한 신고 줄이 표시된다', await 화면.신고줄(메모).first().isVisible(), true);
      await 화면.열기();
      const 미해결목록 = await verify('[미해결] 목록에는 해결한 신고 줄이 표시되지 않는다', await 화면.신고줄(메모).count(), 0);
      await verify('해결한 신고 줄이 표시되고 [미해결] 목록에는 표시되지 않는다', 해결목록 && 미해결목록, true);
    });
  } finally {
    if (번호 !== undefined && !해결함) await 신고해결(page, 번호);
  }
});
