import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 브랜딩설정화면계정 {
  static readonly 주소 = '/admin/settings/branding';

  readonly 틀: 관리틀;
  readonly 저장: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.저장 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(브랜딩설정화면계정.주소);
    await this.틀.제목.waitFor();
  }

  async 저장누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장.click()]);
    await this.틀.제목.waitFor();
  }
}
