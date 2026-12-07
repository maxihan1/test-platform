// 웹 실패 영상 실측용 가짜 케이스. 오래 기다려 테스트 실행기 제한 시간에 끊긴다 (apps/runner/scenario/web-video.test.ts)

import { defineCase, test } from '@platform/kit';

export const spec = defineCase({
  tcId: 'XFV-004',
  name: '제한 시간보다 오래 기다린다',
  precondition: [],
  params: null,
  expected: null,
  platforms: ['desktop'],
});

test(spec, async ({ page }) => {
  await test.step('오래 기다린다', async () => {
    await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent('<h1>기다리는 화면</h1>')}`);
    await page.waitForTimeout(60_000);
  });
});
