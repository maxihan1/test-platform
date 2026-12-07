import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API응답 } from './helpers/api-response.helper.js';
import { 글올리기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-011',
  name: '내 개인 멘션 글 고정 API 호출 시 "멘션된 사용자들에게만 보이는 게시물은 고정될 수 없습니다" 문구가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인 후 고정할 글 준비', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 'MDW-FN-CARD-011');
      글번호 = (await 글올리기(page, '@qa_user2 MDW-FN-CARD-011 개인 멘션', { 공개범위: 'direct' })).id;
      await verify('고정할 글 번호가 조회된다', 글번호 !== '', true, { blocker: true });
    });

    await test.step('내 개인 멘션 글 고정 API 호출', async () => {
      const 응답 = await API응답(page, 'POST', `/api/v1/statuses/${글번호}/pin`);
      await verify('"멘션된 사용자들에게만 보이는 게시물은 고정될 수 없습니다" 문구가 응답된다', 응답.글.includes('멘션된 사용자들에게만 보이는 게시물은 고정될 수 없습니다'), true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
