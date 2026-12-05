import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API응답 } from './helpers/api-response.helper.js';
import { 리스트수, 리스트지우기 } from './helpers/list-data.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-010',
  name: '이름 257자로 리스트 만들기 API 호출 시 리스트가 만들어지지 않고 오류가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(257).describe('리스트 이름 글자 수 — 257자 이상').default(257),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 머리 = 'MDW-FN-LIST-010 ';

  try {
    await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 리스트지우기(page, 머리);
      await verify('지난 실행이 남긴 리스트가 없다', await 리스트수(page, 머리), 0, { blocker: true });
    });

    await test.step('이름 257자로 리스트 만들기 API 호출', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/lists', { title: 머리.padEnd(params.글자수, '가') });
      const 오류 = await verify('오류가 응답된다', 응답.상태 >= 400, true);
      const 없음 = await verify('그 이름의 리스트가 생기지 않는다', await 리스트수(page, 머리), 0);
      await verify('리스트가 만들어지지 않고 오류가 응답된다', 오류 && 없음, true);
    });
  } finally {
    await 리스트지우기(page, 머리);
  }
});
