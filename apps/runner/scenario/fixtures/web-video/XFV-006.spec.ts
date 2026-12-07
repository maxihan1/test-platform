// 웹 실패 영상 실측용 가짜 케이스. 케이스가 자기 탭을 닫은 뒤 Fail 로 끝난다. 닫기 전까지의 영상이 남아야 한다 (apps/runner/scenario/web-video.test.ts)

import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'XFV-006',
  name: '탭을 닫고 Fail 이다',
  precondition: [],
  params: null,
  expected: null,
  platforms: ['desktop'],
});

test(spec, async ({ page }) => {
  await test.step('화면을 띄우고 탭을 닫는다', async () => {
    await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent('<h1>닫을 탭</h1>')}`);
    await page.waitForTimeout(300);
    await page.close();
    await verify('탭이 열려 있다', page.isClosed(), false);
  });
});
