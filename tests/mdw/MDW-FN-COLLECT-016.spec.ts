import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 컬렉션만들기, 내컬렉션들 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 컬렉션목록화면 } from './pages/collections.page.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-016',
  name: '컬렉션 9개인 상태에서 새 컬렉션 만들기 시 컬렉션 10개가 표시된다',
  precondition: ['컬렉션 9개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);
  const 목록 = new 컬렉션목록화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 로그인 후 컬렉션 9개 만들기', async () => {
    사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    for (let n = 1; n <= 9; n += 1) await 컬렉션만들기(page, `컬렉션${n}`, ['hana_photo']);
  });

  await test.step('컬렉션 9개 확인', async () => {
    await verify('컬렉션이 9개 있다', (await 내컬렉션들(page)).length, 9, { blocker: true });
  });

  await test.step('새 컬렉션 만들기', async () => {
    await 만들기.열기();
    await 만들기.계정추가('hana_photo', 'hana_photo');
    await 만들기.다음단계로();
    await 만들기.칸채우기(만들기.이름칸, '컬렉션10');
    await 만들기.만들기누르기();
    await 목록.열기(사용자명);
    await verify('컬렉션 10개가 표시된다', await 나타났나(목록.개수제목('컬렉션 10개')), true);
  });
});
