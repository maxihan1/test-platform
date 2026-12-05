import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고창 } from './pages/report.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-REPORT-003',
  name: '[이 컬렉션 신고] 선택 시 신고 창이 노출된다',
  precondition: ['두 번째 사용자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고창(page);

  await test.step('두 번째 사용자 로그인', async () => {
    await 로그인하기(page, params.user2Id, params.user2Password);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('qa_user1 컬렉션 [이 컬렉션 신고] 선택', async () => {
    await 신고.컬렉션에서열기('qa_user1', '좋아하는 사진가');
    await verify('[이 컬렉션 신고] 선택 시 신고 창이 노출된다', await 신고.창.상자.isVisible(), true);
  });
});
