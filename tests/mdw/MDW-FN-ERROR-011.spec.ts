import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글찾기, 글지우기, 내번호 } from './helpers/api.helper.js';
import { API응답 } from './helpers/api-response.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-011',
  name: '개인 멘션으로 hana_photo 글을 인용하는 API 호출 시 "개인 멘션에서 다른 사람의 게시물을 인용할 수 없습니다." 문구가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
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
      인용할글 = (await 계정글찾기(page, 'hana_photo', '남산 야경'))?.id ?? '';
      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('개인 멘션으로 hana_photo 글을 인용하는 API 호출', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-ERROR-011 개인 멘션 인용', visibility: 'direct', quoted_status_id: 인용할글 });
      만든글 = 응답.상태 < 300 ? ((응답.본문 as { id?: string }).id ?? '') : '';
      await verify('"개인 멘션에서 다른 사람의 게시물을 인용할 수 없습니다." 문구가 응답된다', 응답.글.includes('개인 멘션에서 다른 사람의 게시물을 인용할 수 없습니다.'), true);
    });
  } finally {
    if (만든글) await 글지우기(page, 만든글);
  }
});
