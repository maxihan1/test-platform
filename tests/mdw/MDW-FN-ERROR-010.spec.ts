import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { API응답 } from './helpers/api-response.helper.js';
import { 계정글원본 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-010',
  name: 'seoyeon_books 인용 불가 글을 인용하는 API 호출 시 404 응답과 "인용하려는 게시물이 존재하지 않습니다." 문구가 응답된다',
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
  let 인용할글 = '';

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      인용할글 = String((await 계정글원본(page, 'seoyeon_books', (글) => (글['quote_approval'] as { automatic?: string[]; manual?: string[] } | undefined)?.automatic?.length === 0 && (글['quote_approval'] as { manual?: string[] }).manual?.length === 0))['id']);
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('seoyeon_books 인용 불가 글을 인용하는 API 호출', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-ERROR-010 인용 불가 글 인용', visibility: 'private', quoted_status_id: 인용할글 });
      만든글 = 응답.상태 < 300 ? ((응답.본문 as { id?: string }).id ?? '') : '';
      await verify('404 응답과 "인용하려는 게시물이 존재하지 않습니다." 문구가 응답된다', 응답.상태 === 404 && 응답.글.includes('인용하려는 게시물이 존재하지 않습니다.'), true);
    });
  } finally {
    if (만든글) await 글지우기(page, 만든글);
  }
});
