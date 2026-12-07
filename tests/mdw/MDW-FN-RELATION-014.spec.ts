import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 진행중투표찾기 } from './helpers/post-find.helper.js';
import { 투표하기 } from './helpers/profile-data.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-014',
  name: '이미 투표한 minjun_dev 진행 중 투표에 신규 가입 계정으로 다시 투표 API 호출 시 "이미 참여한 설문" 문구가 응답된다',
  precondition: ['이미 투표한 minjun_dev 진행 중 투표'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 투표 = '';

  await test.step('신규 가입 계정 로그인 후 minjun_dev 진행 중 투표에 투표', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    투표 = (await 진행중투표찾기(page, 'minjun_dev')) ?? '';
    const 첫투표 = 투표 ? (await 투표하기(page, 투표)).상태 : 0;
    await verify('minjun_dev 진행 중 투표에 한 번 투표한다', 첫투표, 200, { blocker: true });
  });

  await test.step('신규 가입 계정으로 같은 투표 다시 투표 API 호출', async () => {
    const 응답 = await 투표하기(page, 투표);
    await verify('"이미 참여한 설문" 문구가 응답된다', 응답.글.includes('이미 참여한 설문'), true);
  });
});
