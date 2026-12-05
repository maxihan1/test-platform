import type { Locator, Page } from '@playwright/test';

export class 설정메뉴 {
  readonly 메뉴: Locator;
  readonly 제목: Locator;
  readonly 저장: Locator;
  readonly 알림띠: Locator;
  readonly 오류띠: Locator;

  constructor(page: Page) {
    this.메뉴 = page.getByRole('banner').getByRole('navigation');
    this.제목 = page.getByRole('main').getByRole('heading', { level: 1 }).first();
    this.저장 = page.getByRole('main').getByRole('button', { name: /저장/ }).first();
    this.알림띠 = page.locator('.flash-message').first();
    this.오류띠 = page.locator('.flash-message.alert, .error, .flash-message.error').first();
  }

  항목(이름: string | RegExp): Locator {
    return this.메뉴.getByRole('link', { name: 이름 }).first();
  }

  async 그려질때까지(): Promise<void> {
    await this.메뉴.waitFor();
    await this.제목.waitFor();
  }
}

export class 일괄표 {
  readonly 줄들: Locator;

  constructor(page: Page) {
    this.줄들 = page.locator('.batch-table__row');
  }

  줄(글: string | RegExp): Locator {
    return this.줄들.filter({ hasText: 글 }).first();
  }
}
