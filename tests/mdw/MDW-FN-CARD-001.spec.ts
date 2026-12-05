import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-001',
  name: 'minjun_dev 진행 중 단일 선택 투표에서 항목 선택 후 [투표] 선택 시 고른 항목에 "이 답변에 투표함"이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 카드 = 화면.글들.글('오늘 점심 메뉴 골라 주세요');

  await test.step('신규 가입 계정으로 minjun_dev 프로필 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.프로필열기('minjun_dev');
    await 카드.끌어오기();
    await verify('진행 중 단일 선택 투표가 노출된다', await 화면.카드버튼(카드, '투표').isVisible(), true, { blocker: true });
  });

  await test.step('minjun_dev 진행 중 단일 선택 투표에서 항목 선택 후 [투표] 선택', async () => {
    await 화면.카드투표하기(카드, '돈가스');
    const 표시 = await 화면.카드그림(카드, '이 답변에 투표함').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('고른 항목에 "이 답변에 투표함"이 노출된다', 표시, true);
  });
});
