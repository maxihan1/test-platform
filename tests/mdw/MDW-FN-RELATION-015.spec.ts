import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글올리기, 글지우기, API } from './helpers/api.helper.js';
import { 투표하기 } from './helpers/profile-data.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-015',
  name: '신규 가입 계정으로 내가 만든 진행 중 투표 투표 API 호출 시 "자신이 만든 설문에는 투표할 수 없음" 문구가 응답된다',
  precondition: ['내가 만든 진행 중 투표'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 투표 = '';
  let 글번호: string | undefined;

  try {
    await test.step('신규 가입 계정 로그인 후 진행 중 투표 게시', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
      글번호 = (await 글올리기(page, 'MDW-FN-RELATION-015 내 투표', { 투표: { 선택지: ['가', '나'], 초: 3600 } })).id;
      투표 = ((await API(page, 'GET', `/api/v1/statuses/${글번호}`)) as { poll: { id: string } | null }).poll?.id ?? '';
      await verify('진행 중 투표가 게시된다', 투표.length > 0, true, { blocker: true });
    });

    await test.step('신규 가입 계정으로 내 투표 투표 API 호출', async () => {
      const 응답 = await 투표하기(page, 투표);
      await verify('"자신이 만든 설문에는 투표할 수 없음" 문구가 응답된다', 응답.글.includes('자신이 만든 설문에는 투표할 수 없음'), true);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
