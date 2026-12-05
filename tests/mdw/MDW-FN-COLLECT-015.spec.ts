import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-015',
  name: 'hana_photo 시점으로 그 컬렉션 상세 진입 시 "이 컬렉션에 추천되었습니다"와 [나를 제거하기]가 노출된다',
  precondition: ['hana_photo 가 든 일반 회원 컬렉션'],
  held: '보류 — hana_photo 로그인 정보가 없다',
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    hanaId: z.string().describe('hana_photo 로그인 아이디').optional().meta({ secret: true }),
    hanaPassword: z.string().describe('hana_photo 로그인 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);
  let 주소 = '';

  await test.step('일반 회원 컬렉션 찾기 후 hana_photo 로그인', async () => {
    const 회원 = await 다른계정새창(page, params.userId, params.userPassword, true);
    try {
      const 찾은 = (await 내컬렉션들(회원)).find((c) => c.name === '좋아하는 사진가');
      주소 = `/collections/${찾은?.id ?? ''}`;
    } finally {
      await 회원.context().close();
    }
    await 화면으로로그인(page, params.hanaId, params.hanaPassword);
    await verify('hana_photo 가 든 컬렉션 주소를 찾는다', 주소.length > '/collections/'.length, true, { blocker: true });
  });

  await test.step('hana_photo 시점으로 그 컬렉션 상세 진입', async () => {
    await 컬렉션.열기(주소);
    const 문구 = await verify('"이 컬렉션에 추천되었습니다"가 노출된다', await 컬렉션.문구('이 컬렉션에 추천되었습니다').isVisible(), true);
    const 버튼 = await verify('[나를 제거하기]가 노출된다', await 컬렉션.버튼('나를 제거하기').isVisible(), true);
    await verify('"이 컬렉션에 추천되었습니다"와 [나를 제거하기]가 노출된다', 문구 && 버튼, true);
  });
});
