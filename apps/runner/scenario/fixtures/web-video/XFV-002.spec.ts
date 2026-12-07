// 웹 실패 영상 실측용 가짜 케이스. Pass 로 끝난다. Pass 항목은 영상을 남기지 않는다 (apps/runner/scenario/web-video.test.ts)

import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'XFV-002',
  name: '화면 제목이 기대와 같아 Pass 다',
  precondition: [],
  params: null,
  expected: null,
  platforms: ['desktop'],
});

test(spec, async ({ page }) => {
  await test.step('화면을 띄운다', async () => {
    await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent('<h1 id="t">통과 화면</h1>')}`);
    await verify('제목이 기대와 같다', await page.locator('#t').innerText(), '통과 화면');
  });
});
