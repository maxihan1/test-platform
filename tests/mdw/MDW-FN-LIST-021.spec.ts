import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트만들기, 리스트구성원넣기 } from './helpers/list-data.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-021',
  name: '구성원 minjun_dev 가 든 리스트에 같은 구성원을 다시 넣는 API 호출 시 "이미 목록에 존재합니다" 문구가 응답된다',
  precondition: ['구성원 minjun_dev 가 든 리스트'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 번호 = '';

  await test.step('신규 가입 계정으로 minjun_dev 가 든 리스트 만들기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'minjun_dev', 'follow');
    번호 = await 리스트만들기(page, 'MDW-FN-LIST-021 리스트');
    const 응답 = await 리스트구성원넣기(page, 번호, 'minjun_dev');
    await verify('minjun_dev 가 리스트에 들어간다', 응답.상태, 200, { blocker: true });
  });

  await test.step('같은 구성원을 다시 넣는 API 호출', async () => {
    const 응답 = await 리스트구성원넣기(page, 번호, 'minjun_dev');
    await verify('"이미 목록에 존재합니다" 문구가 응답된다', 응답.글.includes('이미 목록에 존재합니다'), true);
  });
});
