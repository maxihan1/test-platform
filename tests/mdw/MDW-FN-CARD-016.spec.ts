import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정미디어글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 필터만들기, 필터이름들, 필터지우기 } from './helpers/settings-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-016',
  name: '필터 키워드가 든 미디어 글이 있는 화면 진입 시 그 글의 미디어만 경고와 함께 가려져 표시된다',
  precondition: ['"경고와 함께 미디어 숨기기" 필터가 있는 일반 회원 로그인 상태'],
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
  const 머리 = 'MDW-FN-CARD-016';
  const 필터이름 = 'MDW-FN-CARD-016 필터';
  const 본문 = `${머리} 거름말016 미디어 글`;
  let 남: 다른계정글 | undefined;

  try {
    await test.step('필터를 만든 뒤 두 번째 사용자가 키워드 미디어 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 필터지우기(page, 필터이름);
      await 필터만들기(page, 필터이름, { 키워드: '거름말016', 동작: 'blur', 문맥: ['home', 'notifications', 'public', 'thread', 'account'] });
      남 = await 다른계정미디어글올리기(page, params.user2Id, params.user2Password, 머리, 본문);
      await verify('필터와 키워드 미디어 글이 준비된다', (await 필터이름들(page)).includes(필터이름), true, { blocker: true });
    });

    await test.step('필터 키워드가 든 미디어 글이 있는 화면 진입', async () => {
      if (!남) throw new Error('두 번째 사용자 글이 없다');
      await 화면.열기(남.글.url);
      const 글보임 = await verify('키워드 미디어 글 본문이 표시된다', await 화면.문구(본문).isVisible(), true);
      const 경고 = await verify('그 글의 미디어가 경고와 함께 가려진다', await 화면.문구(필터이름).isVisible(), true);
      await verify('그 글의 미디어만 경고와 함께 가려져 표시된다', 글보임 && 경고, true);
    });
  } finally {
    await 다른계정정리(남);
    await 필터지우기(page, 필터이름);
  }
});
