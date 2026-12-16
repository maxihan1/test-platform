import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from '../helpers/app.helper.js';
import { PNG풀기 } from '../helpers/png.helper.js';
import { 설정줄누르기, 설정줄부제읽기, 설정줄켜졌나, 제목줄글자 } from '../helpers/system.helper.js';

export class 게시기본값화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/게시 기본값';
  static readonly 앵커 = 제목줄글자('게시 기본값');
  static readonly 안내 = 앱id('text');
  static readonly 줄제목들 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;

  static 줄제목(제목: string): string {
    return `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/title").text(${JSON.stringify(제목)}))`;
  }

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 게시기본값화면.앵커, 시간);
  }

  async 안내읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 게시기본값화면.안내, 10_000))) return '';
    return this.driver.$(게시기본값화면.안내).getText();
  }

  async 항목누르기(제목: string): Promise<void> {
    await 설정줄누르기(this.driver, 제목);
  }

  async 항목값읽기(제목: string): Promise<string> {
    return 설정줄부제읽기(this.driver, 제목);
  }

  async 항목켜졌나(제목: string): Promise<boolean> {
    if (!(await 설정줄켜졌나(this.driver, 제목))) return false;
    const 다른제목 = (await 글자들(this.driver, 게시기본값화면.줄제목들)).find((글) => 글 !== '' && 글 !== 제목);
    if (다른제목 === undefined) throw new Error(`[${제목}] 줄과 글자 진하기를 비교할 다른 줄이 [게시 기본값] 화면에 없다`);
    const 대상 = await 글자대비(this.driver, 게시기본값화면.줄제목(제목));
    const 기준 = await 글자대비(this.driver, 게시기본값화면.줄제목(다른제목));
    return 대상 >= 기준 * 0.7;
  }
}

async function 글자대비(driver: AppDriver, 주소: string): Promise<number> {
  const 그림 = await PNG풀기(Buffer.from(await driver.$(주소).takeScreenshot(), 'base64'));
  let 밝음 = 0;
  let 어둠 = 255;
  for (let i = 0; i + 2 < 그림.점.length; i += 그림.칸) {
    const 빛 = 0.299 * (그림.점[i] ?? 0) + 0.587 * (그림.점[i + 1] ?? 0) + 0.114 * (그림.점[i + 2] ?? 0);
    밝음 = Math.max(밝음, 빛);
    어둠 = Math.min(어둠, 빛);
  }
  return 밝음 - 어둠;
}
