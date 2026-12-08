import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 줄찾기 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';
import { 해시태그타임라인화면 } from './hashtag-timeline.page.js';

export class 해시태그관리화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/해시태그 관리';
  static readonly 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 태그이름들 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 해제버튼들 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/options_btn"))`;
  static readonly 창제목 = `android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 창문구 = 'id=android:id/message';
  static readonly 창버튼들 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().className("android.widget.Button"))';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 해시태그관리화면.해제버튼들, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 해시태그관리화면.제목);
  }

  async 태그이름들읽기(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 글자들(this.driver, 해시태그관리화면.태그이름들);
  }

  async 줄부제읽기(태그: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, 태그.replace(/^#/, ''), { 목록: 'list' });
    return 줄.$(앱id('subtitle')).getText();
  }

  async 줄수(): Promise<number> {
    if (!(await this.떴나())) return 0;
    return (await 글자들(this.driver, 해시태그관리화면.태그이름들)).length;
  }

  async 해제버튼수(): Promise<number> {
    if (!(await 뜰때까지(this.driver, 해시태그관리화면.해제버튼들, 10_000))) return 0;
    return (await this.driver.$$(해시태그관리화면.해제버튼들).getElements()).length;
  }

  async 해제누르기(태그: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 태그, { 목록: 'list' });
    await 줄.$(앱id('options_btn')).click();
    if (!(await 뜰때까지(this.driver, 해시태그관리화면.창버튼들, 10_000))) throw new Error(`"${태그}" 줄 해제 버튼을 눌렀지만 확인 창이 안 떴다`);
  }

  async 창제목읽기(): Promise<string> {
    return 글읽기(this.driver, 해시태그관리화면.창제목);
  }

  async 창문구읽기(): Promise<string> {
    return 글읽기(this.driver, 해시태그관리화면.창문구);
  }

  async 창버튼들읽기(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 해시태그관리화면.창버튼들, 10_000))) return [];
    return 부모안글자들(this.driver, 'android:id/buttonPanel', 'new UiSelector().className("android.widget.Button")');
  }

  async 창버튼누르기(글: string): Promise<void> {
    await 누르기(this.driver, `android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().text(${JSON.stringify(글)}))`);
  }

  async 줄누르기(태그: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 태그, { 목록: 'list' });
    await 줄.$(앱id('title')).click();
    if (!(await new 해시태그타임라인화면(this.driver).떴나())) throw new Error(`"${태그}" 줄을 눌렀지만 해시태그 타임라인이 안 떴다`);
  }
}
