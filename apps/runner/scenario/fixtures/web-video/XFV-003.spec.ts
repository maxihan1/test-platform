// 웹 실패 영상 실측용 가짜 케이스. 시나리오 단계가 자기 탭을 닫는다. 다음 단계는 새 탭에서 돈다 (apps/runner/scenario/web-video.test.ts)

import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'XFV-003',
  name: '화면을 띄우고 탭을 닫는다',
  precondition: [],
  params: null,
  expected: null,
  platforms: ['desktop'],
});

test(spec, async ({ page }) => {
  await test.step('화면을 띄우고 탭을 닫는다', async () => {
    await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent('<h1 id="t">첫 탭</h1>')}`);
    await page.waitForTimeout(300);
    await verify('제목이 보인다', await page.locator('#t').innerText(), '첫 탭');
    await page.close();
  });
});
