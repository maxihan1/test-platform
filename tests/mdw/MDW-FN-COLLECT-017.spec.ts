import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 컬렉션만들기, 내컬렉션들 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-017',
  name: '컬렉션 10개인 상태에서 새 컬렉션 화면 진입 시 "컬렉션의 최대 개수에 도달하였습니다" 문구가 노출된다',
  precondition: ['컬렉션 10개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);

  await test.step('신규 가입 계정 로그인 후 컬렉션 10개 만들기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    for (let n = 1; n <= 10; n += 1) await 컬렉션만들기(page, `컬렉션${n}`, ['hana_photo']);
  });

  await test.step('컬렉션 10개 확인', async () => {
    await verify('컬렉션이 10개 있다', (await 내컬렉션들(page)).length, 10, { blocker: true });
  });

  await test.step('새 컬렉션 화면 진입', async () => {
    await 만들기.열기();
    await verify('"컬렉션의 최대 개수에 도달하였습니다" 문구가 노출된다', await 나타났나(만들기.문구('컬렉션의 최대 개수에 도달하였습니다')), true);
  });
});
