import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트목록화면 } from './pages/lists.page.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-007',
  name: '리스트 편집 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 리스트목록화면(page);
  const 리스트 = new 리스트화면(page);

  await test.step('일반 회원 로그인 후 리스트 "개발 소식" 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 목록.열기();
    await 목록.리스트선택('개발 소식');
    await 리스트.설정열기();
    await verify('리스트 "개발 소식" 화면에 [리스트 편집]이 노출된다', await 나타났나(리스트.편집), true, { blocker: true });
  });

  await test.step('리스트 "개발 소식" 화면 [리스트 편집] 선택', async () => {
    await 리스트.편집누르기();
    await verify('리스트 편집 화면으로 이동한다', /^\/lists\/\d+\/edit$/.test(리스트.주소경로()), true);
  });
});
