// 웹 실패 영상 실측용 가짜 케이스. 화면을 띄우고 확인이 틀려 Fail 로 끝난다 (apps/runner/scenario/web-video.test.ts)

import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'XFV-001',
  name: '화면 제목이 기대와 달라 Fail 이다',
  precondition: [],
  params: null,
  expected: null,
  platforms: ['desktop', 'mobile'],
});

test(spec, async ({ page }) => {
  await test.step('화면을 띄운다', async () => {
    await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent('<h1 id="t">실패 화면</h1>')}`);
    await page.waitForTimeout(300);
    await verify('제목이 기대와 같다', await page.locator('#t').innerText(), '다른 제목');
  });
});
