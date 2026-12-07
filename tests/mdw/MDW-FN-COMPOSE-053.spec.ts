import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-053',
  name: '본문 입력 후 [게시] 버튼 선택 시 본문 입력칸이 비워지고 "게시하였습니다." 알림과 [열기] 링크가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    본문: z.string().min(1).max(500).describe('게시할 본문 — 1~500자').default('MDW-FN-COMPOSE-053 게시 확인 글'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('본문 입력 후 [게시] 버튼 선택', async () => {
      await 화면.쓰기(params.본문);
      글번호 = (await 화면.게시하고응답()).id;
      const 떴다 = await 화면.알림('게시하였습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 비움 = await verify('본문 입력칸이 비워진다', await 화면.본문값(), '');
      const 알림 = await verify('게시 완료 알림이 노출된다', 떴다, true);
      const 열기 = await verify('[열기] 링크가 노출된다', await 화면.열기링크.isVisible(), true);
      await verify('본문 입력칸이 비워지고 "게시하였습니다." 알림과 [열기] 링크가 노출된다', 비움 && 알림 && 열기, true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
