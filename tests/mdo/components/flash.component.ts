import type { Locator, Page } from '@playwright/test';

export class 알림 {
  readonly 모두: Locator;
  readonly 성공: Locator;
  readonly 오류: Locator;

  constructor(page: Page) {
    this.모두 = page.locator('.flash-message');
    this.성공 = page.locator('.flash-message.notice');
    this.오류 = page.locator('.flash-message.alert');
  }

  글(문구: string): Locator {
    return this.모두.filter({ hasText: 문구 });
  }
}
