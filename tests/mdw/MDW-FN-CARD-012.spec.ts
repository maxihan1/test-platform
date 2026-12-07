import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API응답 } from './helpers/api-response.helper.js';
import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-012',
  name: '두 번째 사용자 글 고정 API 호출 시 "다른 사람의 게시물은 고정될 수 없습니다" 문구가 응답된다',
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
  let 글번호 = '';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 고정할 글 준비', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 'MDW-FN-CARD-012', 'MDW-FN-CARD-012 둘째 글');
      글번호 = 남.글.id;
      await verify('고정할 글 번호가 조회된다', 글번호 !== '', true, { blocker: true });
    });

    await test.step('두 번째 사용자 글 고정 API 호출', async () => {
      const 응답 = await API응답(page, 'POST', `/api/v1/statuses/${글번호}/pin`);
      await verify('"다른 사람의 게시물은 고정될 수 없습니다" 문구가 응답된다', 응답.글.includes('다른 사람의 게시물은 고정될 수 없습니다'), true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
