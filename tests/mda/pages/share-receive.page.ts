import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 딥링크열기 } from '@platform/kit/parts';

import { 글쓰기화면 } from './compose.page.js';

export class 공유받기화면 {
  static readonly 주소 = 'app:.ExternalShareActivity/org.joinmastodon.android:id/fragment_wrap';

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
}
