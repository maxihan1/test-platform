import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-013',
  name: '로그인 화면 로그인 응답 502 모킹 후 [로그인] 선택 시 "게임 API 서버에 연결하지 못했습니다 ()" 문구가 오류 줄에 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 화면', '로그인 응답 502 모킹'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  await test.step('로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기();
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
  });
  await test.step('로그인 응답을 502 "게임 API 서버에 연결하지 못했습니다 ()"로 모킹 후 [로그인] 선택', async () => {
    await page.context().route('**/api/login', async (route) => {
      await route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ message: '게임 API 서버에 연결하지 못했습니다 ()' }) });
    });
    try {
      await 화면.입력(params.loginId ?? '', params.password ?? '');
      await 화면.로그인누르기();
      await verify('"게임 API 서버에 연결하지 못했습니다 ()" 문구가 오류 줄에 노출된다', await 화면.오류뜨나('게임 API 서버에 연결하지 못했습니다 ()'), true);
    } finally {
      await page.context().unroute('**/api/login');
    }
  });
});
