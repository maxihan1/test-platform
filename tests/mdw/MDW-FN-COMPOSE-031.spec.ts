import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API응답 } from './helpers/api-response.helper.js';
import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-031',
  name: '항목 5개로 설문 게시 요청 시 "항목은 4개를 넘을 수 없습니다" 문구가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    항목수: z.number().int().describe('설문 항목 수 — 5~8개').default(5),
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

    await test.step('항목 5개로 설문 게시 요청', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-COMPOSE-031 설문', poll: { options: Array.from({ length: params.항목수 }, (_, 순번) => `항목${String(순번 + 1)}`), expires_in: 86400 } });
      const 결과 = 응답.본문 as { id?: string; error?: string; created_at?: string; poll?: { options: unknown[]; expires_at: string | null } } | null;
      글번호 = 결과?.id ?? '';
      await verify('"항목은 4개를 넘을 수 없습니다" 문구가 응답된다', 응답.글.includes('항목은 4개를 넘을 수 없습니다'), true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
