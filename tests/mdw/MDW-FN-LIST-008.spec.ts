import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API } from './helpers/api.helper.js';
import { 한도안에생겼나 } from './helpers/wait.helper.js';
import { 리스트만들기화면 } from './pages/list-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-008',
  name: '리스트 이름을 비우고 [만들기] 선택 시 리스트가 만들어지지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 리스트만들기화면(page);

  await test.step('일반 회원 로그인 후 리스트 만들기 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 만들기.열기();
    await verify('리스트 이름 입력칸이 비어 있다', await 만들기.이름길이(), 0, { blocker: true });
  });

  await test.step('리스트 이름을 비우고 [만들기] 선택', async () => {
    await 만들기.빈채로만들기();
    const 생김 = await 한도안에생겼나(async () => ((await API(page, 'GET', '/api/v1/lists')) as { title: string }[]).some((l) => l.title.trim() === ''), 5);
    await verify('리스트가 만들어지지 않는다', 생김, false);
  });
});
