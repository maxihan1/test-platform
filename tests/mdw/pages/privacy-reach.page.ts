import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';

export class 개인정보와도달화면 {
  static readonly 주소 = '/settings/privacy';

  readonly 설정: 설정메뉴;

  constructor(private readonly page: Page) {
    this.설정 = new 설정메뉴(page);
  }

  항목(이름: string): Locator {
    return this.page.getByRole('checkbox', { name: 이름 }).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(개인정보와도달화면.주소);
    await this.설정.그려질때까지();
  }
}
