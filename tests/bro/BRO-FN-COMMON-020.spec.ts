import { defineCase, test, verify } from '@platform/kit';
import type { Route } from '@playwright/test';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-020',
  name: '공지 화면 공지 저장 응답을 문구 "QA 서버 문구"와 함께 500 으로 모킹 후 저장 시 "QA 서버 문구" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '공지 저장 응답 500 모킹'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-COMMON-020 저장 실패 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('공지 화면 [새 공지] 창 진입', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await 화면.입력({ 제목, 내용: '저장 실패 확인용' });
    await verify('[새 공지] 창 제목 칸에 [QA] 제목이 표시된다', await 화면.제목칸.inputValue(), 제목, { blocker: true });
  });
  await test.step('공지 화면에서 공지 저장 응답을 문구 "QA 서버 문구"와 함께 500 으로 모킹 후 저장', async () => {
    const 주소 = '**/api/ops/notices';
    const 실패 = async (route: Route): Promise<void> => {
      if (route.request().method() !== 'POST') return route.fallback();
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'INTERNAL', message: 'QA 서버 문구' }) });
    };
    await page.context().route(주소, 실패);
    try {
      await 화면.저장누르기();
      const 떴다 = await 화면.알림.글('QA 서버 문구').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"QA 서버 문구" 문구가 토스트로 노출된다', 떴다, true);
    } finally {
      await page.context().unroute(주소, 실패);
    }
  });
});
