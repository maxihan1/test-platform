import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새웹훅화면 {
  static readonly 주소 = '/admin/webhooks/new';

  readonly 틀: 관리틀;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
  }

  async 열기(): Promise<void> {
    await this.page.goto(새웹훅화면.주소);
    await this.이벤트('account.approved').waitFor();
  }

  이벤트(이름: string): Locator {
    return this.틀.본문.getByRole('checkbox', { name: 이름, exact: true });
  }
}
