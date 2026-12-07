import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 연합화면계정 {
  static readonly 주소 = '/admin/instances';

  readonly 틀: 관리틀;
  readonly 도메인허용: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.도메인허용 = this.틀.본문.getByRole('link', { name: '도메인 허용', exact: true }).or(this.틀.본문.getByRole('button', { name: '도메인 허용', exact: true }));
  }

  async 열기(): Promise<void> {
    await this.page.goto(연합화면계정.주소);
    await this.틀.제목.waitFor();
  }
}
