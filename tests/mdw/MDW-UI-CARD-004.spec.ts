import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-004',
  name: '항목마다 득표 결과와 "명" 집계가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-CARD-004 진행 중 투표';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 진행 중 투표 글 게시 후 일반 회원으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리, { poll: { options: ['찬성', '반대'], expires_in: 86400 } });
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기(남.글.url);
      await verify('진행 중 투표 글에 [결과 보기]가 노출된다', await 화면.결과보기.isVisible(), true, { blocker: true });
    });

    await test.step('진행 중 투표 [결과 보기] 선택', async () => {
      await 화면.결과보기누르기();
      const 득표 = await verify('항목마다 득표 결과가 노출된다', await 화면.문구정규(/^0%/).isVisible(), true);
      const 집계 = await verify('"명" 집계가 노출된다', await 화면.문구정규(/\d+ 명/).isVisible(), true);
      await verify('항목마다 득표 결과와 "명" 집계가 노출된다', 득표 && 집계, true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
