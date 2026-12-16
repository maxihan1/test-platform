import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 사라질때까지 } from '@platform/kit/parts';

import { 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';

const 목록안 = (자식: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(${자식})`;

export class 부스트시트 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/list';
  static readonly 손잡이 = 앱id('handle');
  static readonly 항목들 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/title")`);
  static readonly 시트글들 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().className("android.widget.TextView"))';

  constructor(private readonly driver: AppDriver) {}

  static 항목(글자: string): string {
    return 목록안(`new UiSelector().resourceId("${꾸러미}:id/title").text(${JSON.stringify(글자)})`);
  }

  async 떴나(시간 = 10_000): Promise<boolean> {
    return (await 뜰때까지(this.driver, 부스트시트.손잡이, 시간)) && 뜰때까지(this.driver, 부스트시트.항목들, 5_000);
  }

  async 항목글자들(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 글자들(this.driver, 부스트시트.항목들);
  }

  async 시트글자들(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 글자들(this.driver, 부스트시트.시트글들);
  }

  async 항목보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 부스트시트.항목(글자), 시간);
  }

  async 항목누르기(글자: string): Promise<void> {
    await 누르기(this.driver, 부스트시트.항목(글자), 10_000);
    await 사라질때까지(this.driver, 부스트시트.손잡이, 10_000);
  }

  async 닫기(): Promise<void> {
    await this.driver.back();
    await 사라질때까지(this.driver, 부스트시트.손잡이, 10_000);
  }
}
