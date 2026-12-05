import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';

export class 외관설정화면 {
  static readonly 주소 = '/settings/preferences/appearance';

  readonly 설정: 설정메뉴;
  readonly 오늘의유행: Locator;
  readonly 느린모드: Locator;

  constructor(private readonly page: Page) {
    this.설정 = new 설정메뉴(page);
    this.오늘의유행 = page.getByRole('checkbox', { name: '오늘의 유행 보이기' });
    this.느린모드 = page.getByRole('checkbox', { name: '느린 모드' });
  }

  async 열기(): Promise<void> {
    await this.page.goto(외관설정화면.주소);
    await this.설정.그려질때까지();
  }

  async 저장하기(): Promise<void> {
    await this.설정.저장.click();
    await this.설정.알림띠.waitFor();
  }
}
