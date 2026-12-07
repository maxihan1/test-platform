import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-004',
  name: '정렬 [가나다순] · [추가된 날짜] · [최근 활동] · [팔로워 많은순]이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);

  await test.step('일반 회원 로그인 후 "좋아하는 사진가" 컬렉션 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 찾은 = (await 내컬렉션들(page)).find((c) => c.name === '좋아하는 사진가');
    await 컬렉션.열기(`/collections/${찾은?.id ?? ''}`);
    await verify('"좋아하는 사진가" 컬렉션 화면이 노출된다', await 컬렉션.정렬.isVisible(), true, { blocker: true });
  });

  await test.step('"좋아하는 사진가" 컬렉션 정렬 선택', async () => {
    await 컬렉션.정렬열기();
    const 가나다 = await verify('[가나다순]이 노출된다', await 컬렉션.선택지있나('가나다순'), true);
    const 날짜 = await verify('[추가된 날짜]가 노출된다', await 컬렉션.선택지있나('추가된 날짜'), true);
    const 활동 = await verify('[최근 활동]이 노출된다', await 컬렉션.선택지있나('최근 활동'), true);
    const 팔로워 = await verify('[팔로워 많은순]이 노출된다', await 컬렉션.선택지있나('팔로워 많은순'), true);
    await verify('정렬 [가나다순] · [추가된 날짜] · [최근 활동] · [팔로워 많은순]이 노출된다', 가나다 && 날짜 && 활동 && 팔로워, true);
  });
});
