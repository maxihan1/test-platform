import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 새공지사항화면 {
  static readonly 주소 = '/admin/announcements/new';

  readonly 틀: 관리틀;
  readonly 공지칸: Locator;
  readonly 생성버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.공지칸 = this.틀.본문.getByRole('textbox', { name: '공지사항', exact: true });
    this.생성버튼 = this.틀.본문.getByRole('button', { name: '공지사항 생성', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(새공지사항화면.주소);
    await this.공지칸.waitFor();
  }

  async 생성(글: string): Promise<void> {
    await this.공지칸.fill(글);
    await Promise.all([this.page.waitForURL((u) => u.pathname === '/admin/announcements'), this.생성버튼.click()]);
    await this.틀.제목.waitFor();
  }
}
