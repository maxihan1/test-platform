import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 계정목록권한화면 {
  static readonly 주소 = '/admin/accounts';

  readonly 틀: 관리틀;
  readonly 계정링크들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.계정링크들 = this.틀.본문.getByRole('link', { name: / @[A-Za-z0-9_]+$/ });
  }

  async 열기(조건 = ''): Promise<void> {
    await this.page.goto(`${계정목록권한화면.주소}${조건}`);
    await this.틀.제목.waitFor();
  }

  async 하나뿐인계정열기(): Promise<string> {
    const 이름 = ((await this.계정링크들.first().innerText()).split('@').pop() ?? '').trim();
    await Promise.all([this.page.waitForURL((u) => /^\/admin\/accounts\/\d+$/.test(u.pathname)), this.계정링크들.first().click()]);
    await this.틀.제목.waitFor();
    return 이름;
  }
}
