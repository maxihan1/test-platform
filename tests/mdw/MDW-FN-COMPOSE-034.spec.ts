import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API응답 } from './helpers/api-response.helper.js';
import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-034',
  name: '같은 글자 항목 2개로 설문 게시 요청 시 "중복된 항목 있음" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    항목글자: z.string().min(1).max(50).describe('두 항목에 똑같이 넣을 글자 — 1~50자').default('같은 항목'),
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

    await test.step('같은 글자 항목 2개로 설문 게시 요청', async () => {
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-COMPOSE-034 설문', poll: { options: [params.항목글자, params.항목글자], expires_in: 86400 } });
      const 결과 = 응답.본문 as { id?: string; error?: string; created_at?: string; poll?: { options: unknown[]; expires_at: string | null } } | null;
      글번호 = 결과?.id ?? '';
      await verify('"중복된 항목 있음" 문구가 노출된다', 응답.글.includes('중복된 항목 있음'), true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
