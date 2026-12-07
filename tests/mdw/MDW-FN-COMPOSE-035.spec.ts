import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API응답 } from './helpers/api-response.helper.js';
import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-035',
  name: '기간 4분으로 설문 게시 요청 시 설문 글이 게시되지 않고 오류가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    기간분: z.number().int().describe('투표 기간(분) — 1~4분').default(4),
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

    await test.step('기간 4분으로 설문 게시 요청', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-COMPOSE-035 설문', poll: { options: ['가', '나'], expires_in: params.기간분 * 60 } });
      const 결과 = 응답.본문 as { id?: string; error?: string; created_at?: string; poll?: { options: unknown[]; expires_at: string | null } } | null;
      글번호 = 결과?.id ?? '';
      const 막힘 = await verify('설문 글이 게시되지 않는다', 응답.상태 >= 400, true);
      const 오류 = await verify('오류가 응답된다', (결과?.error ?? '') !== '', true);
      await verify('설문 글이 게시되지 않고 오류가 응답된다', 막힘 && 오류, true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
