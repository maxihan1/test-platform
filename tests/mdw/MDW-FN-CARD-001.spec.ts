import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-001',
  name: '두 번째 사용자 진행 중 단일 선택 투표에서 항목 선택 후 [투표] 선택 시 고른 항목에 "이 답변에 투표함"이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태', '두 번째 사용자가 마감 기한이 남은 단일 선택 투표 글을 게시한 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-CARD-001 점심 투표';
  const 카드 = 화면.글들.글(머리);
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 진행 중 단일 선택 투표 글 게시 후 신규 가입 계정으로 qa_user2 프로필 화면 진입', async () => {
      const [올린] = await Promise.all([
        다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리, { poll: { options: ['돈가스', '비빔밥'], expires_in: 86400, multiple: false } }),
        신규계정로그인(page, params.adminId, params.adminPassword),
      ]);
      남 = 올린;
      await 화면.프로필열기('qa_user2');
      await 카드.끌어오기();
      await verify('진행 중 단일 선택 투표가 노출된다', await 화면.카드버튼(카드, '투표').isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 진행 중 단일 선택 투표에서 항목 선택 후 [투표] 선택', async () => {
      await 화면.카드투표하기(카드, '돈가스');
      const 표시 = await 화면.카드그림(카드, '이 답변에 투표함').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('고른 항목에 "이 답변에 투표함"이 노출된다', 표시, true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
