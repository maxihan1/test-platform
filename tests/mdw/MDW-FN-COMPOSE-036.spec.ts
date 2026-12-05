import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API응답 } from './helpers/api-response.helper.js';
import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-036',
  name: '기간 5분으로 설문 게시 요청 시 기간 5분인 설문 글이 게시된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    기간분: z.number().int().describe('투표 기간(분) — 5~60분').default(5),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('기간 5분으로 설문 게시 요청', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-COMPOSE-036 설문', poll: { options: ['가', '나'], expires_in: params.기간분 * 60 } });
      const 결과 = 응답.본문 as { id?: string; error?: string; created_at?: string; poll?: { options: unknown[]; expires_at: string | null } } | null;
      글번호 = 결과?.id ?? '';
      const 게시 = await verify('설문 게시가 성공으로 응답된다', 응답.상태, 200);
      const 기간 = Math.round((Date.parse(결과?.poll?.expires_at ?? '') - Date.parse(결과?.created_at ?? '')) / 60_000);
      const 맞음 = await verify('설문 기간이 기대값과 일치한다', 기간, params.기간분);
      await verify('기간 5분인 설문 글이 게시된다', 게시 && 맞음, true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
