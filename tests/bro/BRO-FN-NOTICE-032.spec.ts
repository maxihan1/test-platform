import { defineCase, test, verify } from '@platform/kit';
import type { Route } from '@playwright/test';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-032',
  name: '공지 지우기 확인 창 지우기 응답을 500 으로 모킹 후 [지우기] 선택 시 토스트가 노출되지 않고 그 공지가 표에 그대로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 공지 지우기 확인 창 열림', '공지 지우기 응답 500 모킹'],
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
  const 제목 = `[QA] BRO-FN-NOTICE-032 지우기 실패 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  let 번호 = 0;
  await test.step('[QA] 공지 1건 등록', async () => {
    번호 = await 공지만들기(page, { title: 제목, body: '지우기 실패 확인용' });
  });
  await test.step('공지 화면 그 공지 [지우기] 버튼 선택', async () => {
    await 화면.열기();
    await 화면.지우기열기(제목);
    await verify('[QA] 공지 지우기 확인 창이 노출된다', await 화면.창.버튼('지우기').isVisible(), true, { blocker: true });
  });
  await test.step('지우기 응답을 500 으로 모킹 후 [지우기] 선택', async () => {
    const 주소 = `**/api/ops/notices/${String(번호)}`;
    const 실패 = async (route: Route): Promise<void> => {
      if (route.request().method() !== 'DELETE') return route.fallback();
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'INTERNAL', message: '서버 오류' }) });
    };
    await page.context().route(주소, 실패);
    try {
      const 지우기응답 = page.waitForResponse((r) => r.url().endsWith(`/api/ops/notices/${String(번호)}`) && r.request().method() === 'DELETE');
      await 화면.창.버튼('지우기').click();
      await 지우기응답;
      await 화면.창닫힘();
      await 화면.두프레임();
      const 토스트없음 = await verify('토스트가 노출되지 않는다', await 화면.알림.모두.first().isVisible(), false);
      const 그대로 = await verify('그 공지가 표에 그대로 표시된다', await 화면.줄(제목).isVisible(), true);
      await verify('토스트가 노출되지 않고 그 공지가 표에 그대로 표시된다', 토스트없음 && 그대로, true);
    } finally {
      await page.context().unroute(주소, 실패);
    }
  });
});
