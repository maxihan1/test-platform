import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 컬렉션목록화면 } from './pages/collections.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-002',
  name: '제목 "내 컬렉션"과 탭 [내가 만듦] · [나를 추천함], "좋아하는 사진가" 카드가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 컬렉션목록화면(page);
  let 사용자명 = '';

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    사용자명 = await 내사용자명(page);
    await verify('내 사용자명을 읽는다', 사용자명 !== '', true, { blocker: true });
  });

  await test.step('내 컬렉션 목록 화면 진입', async () => {
    await 목록.열기(사용자명);
    const 제목 = await verify('제목 "내 컬렉션"이 노출된다', await 목록.화면제목('내 컬렉션').isVisible(), true);
    const 만듦 = await verify('[내가 만듦] 탭이 노출된다', await 목록.탭('내가 만듦').isVisible(), true);
    const 추천 = await verify('[나를 추천함] 탭이 노출된다', await 목록.탭('나를 추천함').isVisible(), true);
    const 카드 = await verify('"좋아하는 사진가" 카드가 노출된다', await 목록.컬렉션('좋아하는 사진가').isVisible(), true);
    await verify('제목 "내 컬렉션"과 탭 [내가 만듦] · [나를 추천함], "좋아하는 사진가" 카드가 노출된다', 제목 && 만듦 && 추천 && 카드, true);
  });
});
