import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 차단이메일도메인화면계정 {
  static readonly 주소 = '/admin/email_domain_blocks';

  readonly 틀: 관리틀;
  readonly 삭제하기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.삭제하기 = this.틀.본문.getByRole('button', { name: '삭제하기', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(차단이메일도메인화면계정.주소);
    await this.틀.제목.waitFor();
  }

  async 삭제하기누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.삭제하기.click()]);
    await this.틀.제목.waitFor();
  }
}
