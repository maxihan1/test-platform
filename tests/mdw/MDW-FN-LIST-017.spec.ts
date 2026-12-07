import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 리스트수, 리스트만들기 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트만들기화면 } from './pages/list-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIST-017',
  name: '리스트 50개인 상태에서 리스트 하나 더 만들기 시 "리스트 최대 개수를 초과합니다" 문구가 노출된다',
  precondition: ['리스트 50개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 리스트만들기화면(page);

  await test.step('신규 가입 계정 로그인 후 리스트 50개 만들기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    for (let 묶음 = 0; 묶음 < 50; 묶음 += 10) {
      await Promise.all(Array.from({ length: Math.min(10, 50 - 묶음) }, (_, n) => 리스트만들기(page, `리스트${묶음 + n + 1}`)));
    }
  });

  await test.step('리스트 50개 확인', async () => {
    await verify('리스트가 50개 있다', await 리스트수(page, '리스트'), 50, { blocker: true });
  });

  await test.step('리스트 하나 더 만들기', async () => {
    await 만들기.열기();
    await 만들기.이름입력('새 리스트');
    await 만들기.만들기만누르기();
    await verify('"리스트 최대 개수를 초과합니다" 문구가 노출된다', await 나타났나(만들기.문구('리스트 최대 개수를 초과합니다')), true);
  });
});
