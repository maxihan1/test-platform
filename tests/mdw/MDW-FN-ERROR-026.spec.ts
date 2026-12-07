import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 스크립트끈창 } from './helpers/account-window.helper.js';
import { 오류화면 } from './pages/error.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-026',
  name: 'JavaScript 를 끈 브라우저로 /home 진입 시 "마스토돈을 사용하기 위해서는 자바스크립트를 켜 주십시오. 아니면 네이티브 앱 중 하나를 사용할 수 있습니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  let 창: Page | undefined;

  try {
    await test.step('JavaScript 를 끈 브라우저 준비', async () => {
      창 = await 스크립트끈창(page);
      await verify('JavaScript 를 끈 창이 열린다', 창.isClosed(), false, { blocker: true });
    });

    await test.step('JavaScript 를 끈 브라우저로 /home 진입', async () => {
      if (!창) throw new Error('스크립트를 끈 창이 없다');
      const 화면 = new 오류화면(창);
      await 화면.열기('/home');
      await verify('"마스토돈을 사용하기 위해서는 자바스크립트를 켜 주십시오. 아니면 네이티브 앱 중 하나를 사용할 수 있습니다." 문구가 노출된다', (await 화면.화면글()).replace(/\s+/g, ' ').includes('마스토돈을 사용하기 위해서는 자바스크립트를 켜 주십시오. 아니면 네이티브 앱 중 하나를 사용할 수 있습니다.'), true);
    });
  } finally {
    if (창) await 창.context().close();
  }
});
