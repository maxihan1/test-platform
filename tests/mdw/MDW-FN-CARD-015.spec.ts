import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 글올리기상세, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 필터만들기, 필터이름들, 필터지우기 } from './helpers/settings-data.helper.js';
import { 글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-015',
  name: '필터 키워드가 든 글이 있는 [홈] 진입 시 그 글이 경고와 함께 숨겨져 표시된다',
  precondition: ['"경고와 함께 숨기기" 필터가 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 작성 = new 작성화면(page);
  const 머리 = 'MDW-FN-CARD-015';
  const 필터이름 = 'MDW-FN-CARD-015 필터';
  const 키워드 = '거름말015';
  let 남: 다른계정글 | undefined;
  let 대조글번호 = '';

  try {
    await test.step('필터를 만든 뒤 두 번째 사용자가 키워드 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 관계바꾸기(page, (params.user2Id ?? '').split('@')[0] ?? '', 'follow');
      await 필터지우기(page, 필터이름);
      await 필터만들기(page, 필터이름, { 키워드, 동작: 'warn', 문맥: ['home', 'notifications', 'public', 'thread', 'account'] });
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, `${머리} ${키워드} 글`);
      대조글번호 = (await 글올리기상세(남.창, { status: `${머리} 대조 글` })).id;
      await verify('필터와 키워드 글이 준비된다', (await 필터이름들(page)).includes(필터이름), true, { blocker: true });
    });

    await test.step('필터 키워드가 든 글이 있는 [홈] 진입', async () => {
      await 작성.열기();
      await 작성.홈글들.글(`${머리} 대조 글`).끌어오기();
      const 경고 = await verify('그 글에 필터 경고가 표시된다', await 작성.홈문구(필터이름).waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
      const 숨김 = await verify('그 글 본문이 숨겨진다', await 작성.홈문구(`${머리} ${키워드} 글`).isVisible(), false);
      await verify('그 글이 경고와 함께 숨겨져 표시된다', 경고 && 숨김, true);
    });
  } finally {
    if (남 && 대조글번호) await 글지우기(남.창, 대조글번호);
    await 다른계정정리(남);
    await 필터지우기(page, 필터이름);
  }
});
