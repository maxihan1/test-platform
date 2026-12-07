import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 이메일바꾸기화면 {
  static readonly 주소 = '/admin/accounts/:번호/change_email';

  readonly 틀: 관리틀;
  readonly 현재이메일: Locator;
  readonly 새이메일: Locator;
  readonly 바꾸기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.현재이메일 = this.틀.본문.getByRole('textbox', { name: '현재 이메일', exact: true });
    this.새이메일 = this.틀.본문.getByRole('textbox', { name: '새 이메일', exact: true });
    this.바꾸기 = this.틀.본문.getByRole('button', { name: '이메일 바꾸기', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(이메일바꾸기화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 주소열기(번호: string): Promise<number> {
    const 응답 = await this.page.goto(이메일바꾸기화면.주소.replace(':번호', 번호));
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  async 바꾸기제출(이메일: string): Promise<void> {
    await this.새이메일.fill(이메일);
    await Promise.all([this.page.waitForEvent('load'), this.바꾸기.click()]);
    await this.틀.제목.waitFor();
  }
}
