import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { API, 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 투표하기 } from './helpers/profile-data.helper.js';

async function 투표번호(page: Page, 글번호: string): Promise<string> {
  const 글 = (await API(page, 'GET', `/api/v1/statuses/${글번호}`)) as { poll?: { id: string } | null };
  if (!글.poll?.id) throw new Error(`글 ${글번호} 에 투표가 없다`);
  return 글.poll.id;
}

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-014',
  name: '이미 투표한 두 번째 사용자 진행 중 투표에 신규 가입 계정으로 다시 투표 API 호출 시 "이미 참여한 설문" 문구가 응답된다',
  precondition: ['이미 투표한 두 번째 사용자 진행 중 투표'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 투표 = '';
  let 창: Page | undefined;
  let 글번호 = '';

  try {
    await test.step('두 번째 사용자가 진행 중 단일 선택 투표 게시 후 신규 가입 계정으로 그 투표에 투표', async () => {
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      글번호 = (await 글올리기(창, 표식('MDW-FN-RELATION-014 투표'), { 공개범위: 'public', 투표: { 선택지: ['가', '나'], 초: 86_400 } })).id;
      투표 = await 투표번호(창, 글번호);
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      const 첫투표 = (await 투표하기(page, 투표)).상태;
      await verify('두 번째 사용자 진행 중 투표에 한 번 투표한다', 첫투표, 200, { blocker: true });
    });

    await test.step('신규 가입 계정으로 같은 투표 다시 투표 API 호출', async () => {
      const 응답 = await 투표하기(page, 투표);
      await verify('"이미 참여한 설문" 문구가 응답된다', 응답.글.includes('이미 참여한 설문'), true);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
  }
});
