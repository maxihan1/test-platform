import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 처벌상세화면 {
  static readonly 주소 = '/admin/disputes/strikes/:번호';

  readonly 틀: 관리틀;
  readonly 이의제기승인: Locator;
  readonly 이의제기거절: Locator;
  readonly 무효안내: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.이의제기승인 = this.틀.본문.getByRole('link', { name: '이의제기 승인', exact: true });
    this.이의제기거절 = this.틀.본문.getByRole('link', { name: '이의 제기 거절', exact: true });
    this.무효안내 = this.틀.본문.getByText('이 중재기록은 소명이 받아들여졌으며 더이상 유효하지 않습니다');
  }

  async 그려질때까지(): Promise<void> {
    await this.틀.제목.waitFor();
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(처벌상세화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 승인누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.이의제기승인.click()]);
    await this.틀.제목.waitFor();
  }

  async 무효안내뜸(): Promise<boolean> {
    return this.무효안내.waitFor({ timeout: 10_000 }).then(
      () => true,
      () => false,
    );
  }
}
