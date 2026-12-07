import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API응답 } from './helpers/api-response.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-015',
  name: '없는 리스트 번호 주소 진입 시 "요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 응답 = await API응답(page, 'GET', '/api/v1/lists/999999999');
    await verify('리스트 999999999 번이 없다', 응답.상태, 404, { blocker: true });
  });

  await test.step('없는 리스트 번호 주소 진입', async () => {
    await 리스트.열어보기('999999999');
    await verify('"요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 문구가 노출된다', await 나타났나(리스트.없음안내), true);
  });
});
