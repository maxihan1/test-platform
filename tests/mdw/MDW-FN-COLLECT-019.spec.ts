import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-019',
  name: '내 컬렉션 상세 진입 시 [이 컬렉션 신고]가 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);
  let 주소 = '';

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 찾은 = (await 내컬렉션들(page)).find((c) => c.name === '좋아하는 사진가');
    주소 = `/collections/${찾은?.id ?? ''}`;
    await verify('내 컬렉션 "좋아하는 사진가"가 있다', 찾은 !== undefined, true, { blocker: true });
  });

  await test.step('내 컬렉션 상세 진입', async () => {
    await 컬렉션.열기(주소);
    await 컬렉션.메뉴열기();
    await verify('[이 컬렉션 신고]가 노출되지 않는다', await 컬렉션.메뉴항목('이 컬렉션 신고').isVisible(), false);
  });
});
