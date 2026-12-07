import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, 내번호, type 올린글, 표식 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-004',
  name: '공개 글 게시 후 [홈] 화면 진입 시 [홈] 목록 맨 위에 방금 쓴 글이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 머리 = 'MDW-FN-HOME-004 홈 맨 위 글';
  let 글: 올린글 | undefined;
  let 내용 = '';

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('공개 글 게시 후 [홈] 화면 진입', async () => {
      await 내글지우기(page, 머리);
      내용 = 표식(머리);
      글 = await 글올리기(page, 내용);
      await 홈.열기();
      await verify('[홈]에 방금 쓴 글이 표시된다', await 나타났나(홈.글들.글(내용).답장), true);
      await verify('[홈] 목록 맨 위에 방금 쓴 글이 표시된다', (await 홈.첫글글자()).includes(내용), true);
    });
  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
