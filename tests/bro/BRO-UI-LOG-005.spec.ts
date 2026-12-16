import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOG-005',
  name: '[검색] 안내 글 "운영자 · 대상 · 내용"과 표 열 [시각] · [운영자] · [메뉴] · [작업] · [대상] · [내용]이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    안내글: z.string().describe('검색 칸 안내 글').default('운영자 · 대상 · 내용'),
    열이름: z.string().describe('운영자 작업 표 열 이름').default('시각, 운영자, 메뉴, 작업, 대상, 내용'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    const 안내 = await verify('[검색] 안내 글 "운영자 · 대상 · 내용"이 노출된다', await 화면.검색칸.getAttribute('placeholder'), expected.안내글);
    const 열 = await verify('표 열 [시각] · [운영자] · [메뉴] · [작업] · [대상] · [내용]이 노출된다', await 화면.열이름글(), expected.열이름);
    await verify('[검색] 안내 글 "운영자 · 대상 · 내용"과 표 열 [시각] · [운영자] · [메뉴] · [작업] · [대상] · [내용]이 노출된다', 안내 && 열, true);
  });
});
