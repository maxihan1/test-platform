import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 표식 } from './helpers/api.helper.js';
import { 리스트수, 리스트지우기 } from './helpers/list-data.helper.js';
import { 나타났나, 늦은개수 } from './helpers/wait.helper.js';
import { 리스트만들기화면 } from './pages/list-new.page.js';
import { 리스트목록화면 } from './pages/lists.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-007',
  name: '리스트 이름 입력 후 [만들기] 직후 뒤로 가기 시 같은 이름 리스트가 1건만 만들어진다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 리스트만들기화면(page);
  const 목록 = new 리스트목록화면(page);
  const 머리 = 'MDW-FN-LIST-007';

  try {
    await test.step('일반 회원 로그인 후 리스트 이름 입력', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 리스트지우기(page, 머리);
      await 목록.열기();
      await 목록.만들기.click();
      await 만들기.이름칸.waitFor();
      await 만들기.이름입력(표식(머리));
      await verify('지난 실행이 남긴 같은 이름 리스트가 없다', await 리스트수(page, 머리), 0, { blocker: true });
    });

    await test.step('리스트 이름 입력 후 [만들기] 직후 뒤로 가기', async () => {
      await 만들기.만들기만누르기();
      await 만들기.뒤로가기();
      await 나타났나(만들기.본문);
      await verify('같은 이름 리스트가 1건만 만들어진다', await 늦은개수(() => 리스트수(page, 머리)), 1);
    });
  } finally {
    await 리스트지우기(page, 머리);
  }
});
