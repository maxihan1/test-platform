import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-008',
  name: '받는 사람이 아닌 개인 멘션 글 주소 진입 시 404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DETAIL-008 남의 개인 멘션';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자가 다른 사람에게 개인 멘션 게시', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, `@hana_photo ${머리}`, { visibility: 'direct' });
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('개인 멘션 글 주소가 조회된다', 남.글.url !== '', true, { blocker: true });
    });

    await test.step('받는 사람이 아닌 개인 멘션 글 주소 진입', async () => {
      if (!남) throw new Error('개인 멘션 글이 없다');
      await 화면.열어보기(new URL(남.글.url).pathname);
      await verify('404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출된다', await 화면.문구('찾으려는 페이지가 존재하지 않습니다.').isVisible(), true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
