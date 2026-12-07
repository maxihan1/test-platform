import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-005',
  name: '계정 목록 첫 페이지 진입 시 41번째 계정은 첫 페이지에 표시되지 않고 다음 페이지 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 로컬 계정 41건 이상'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);
  let 마흔하나째 = '';

  await test.step('계정 목록 둘째 페이지 첫 계정 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local&page=2');
    마흔하나째 = (await 화면.줄아이디들())[0] ?? '';
    await verify('둘째 페이지에 계정이 1건 이상 표시된다', 마흔하나째 !== '', true, { blocker: true });
  });

  await test.step('계정 목록 첫 페이지 진입', async () => {
    await 화면.열기('?origin=local');
    const 첫쪽 = await 화면.줄아이디들();
    const 없음 = await verify('41번째 계정은 첫 페이지에 표시되지 않는다', 첫쪽.includes(마흔하나째), false);
    const 다음 = await verify('다음 페이지 링크가 노출된다', await 화면.다음쪽.isVisible(), true);
    await verify('41번째 계정은 첫 페이지에 표시되지 않고 다음 페이지 링크가 노출된다', 없음 && 다음, true);
  });
});
