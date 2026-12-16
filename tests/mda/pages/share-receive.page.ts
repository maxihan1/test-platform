import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 딥링크열기 } from '@platform/kit/parts';

import { 글쓰기화면 } from './compose.page.js';

export class 공유받기화면 {
  static readonly 주소 = 'app:.ExternalShareActivity/org.joinmastodon.android:id/fragment_wrap';

  static readonly 계정창제목 = 'android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("org.joinmastodon.android:id/title"))';
  static readonly 계정창줄 = 'id=android:id/text1';
  static readonly 계정창취소 = 'id=android:id/button2';

  readonly 글쓰기: 글쓰기화면;

  constructor(private readonly driver: AppDriver) {
    this.글쓰기 = new 글쓰기화면(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 될때까지(this.driver, async () => (await this.driver.getCurrentActivity()).endsWith('ExternalShareActivity'), 시간);
  }

  async 딥링크로열기(주소: string): Promise<void> {
    await 딥링크열기(this.driver, 주소);
  }

  async 닫혔나(시간 = 10_000): Promise<boolean> {
    return 될때까지(this.driver, async () => !(await this.driver.getCurrentActivity()).endsWith('ExternalShareActivity'), 시간);
  }

  async 계정창제목읽기(시간 = 10_000): Promise<string> {
    if (!(await 뜰때까지(this.driver, 공유받기화면.계정창제목, 시간))) return '';
    return this.driver.$(공유받기화면.계정창제목).getText();
  }

  async 계정창줄들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 공유받기화면.계정창줄, 5_000))) return [];
    return 글자들(this.driver, 공유받기화면.계정창줄);
  }

  async 계정창취소누르기(시간 = 5_000): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 공유받기화면.계정창취소, 시간))) return false;
    await this.driver.$(공유받기화면.계정창취소).click();
    return true;
  }
}
