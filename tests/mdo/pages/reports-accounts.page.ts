import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 신고목록화면계정 {
  static readonly 주소 = '/admin/reports';

  readonly 틀: 관리틀;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
  }

  async 열기(조건 = ''): Promise<void> {
    await this.page.goto(`${신고목록화면계정.주소}${조건}`);
    await this.틀.제목.waitFor();
  }

  상태링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  계정묶음(아이디: string): Locator {
    return this.틀.본문.getByText(`@${아이디}`).first();
  }

  async 상태고르기(이름: string): Promise<void> {
    const 지금 = this.page.url();
    await this.상태링크(이름).click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  async 밑줄있음(이름: string): Promise<boolean> {
    return this.상태링크(이름).evaluate((e) => {
      const 모양 = getComputedStyle(e);
      if (모양.textDecorationLine.includes('underline')) return true;
      return 모양.borderBottomStyle !== 'none' && parseFloat(모양.borderBottomWidth) > 0 && 모양.borderBottomColor === 모양.color;
    });
  }
}
