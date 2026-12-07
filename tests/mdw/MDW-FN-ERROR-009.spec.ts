import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { API응답 } from './helpers/api-response.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-009',
  name: '없는 글 번호를 인용하는 API 호출 시 "인용하려는 게시물이 존재하지 않습니다." 문구가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 만든글 = '';

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);

      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('없는 글 번호를 인용하는 API 호출', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-ERROR-009 없는 글 인용', visibility: 'private', quoted_status_id: '1' });
      만든글 = 응답.상태 < 300 ? ((응답.본문 as { id?: string }).id ?? '') : '';
      await verify('"인용하려는 게시물이 존재하지 않습니다." 문구가 응답된다', 응답.글.includes('인용하려는 게시물이 존재하지 않습니다.'), true);
    });
  } finally {
    if (만든글) await 글지우기(page, 만든글);
  }
});
