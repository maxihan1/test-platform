import type { Locator, Page } from '@playwright/test';

export class 입력창 {
  readonly 창: Locator;
  readonly 제목: Locator;
  readonly 본문: Locator;
  readonly 닫기x: Locator;
  readonly 바닥: Locator;

  constructor(private readonly page: Page) {
    this.창 = page.getByRole('dialog').last();
    this.제목 = this.창.locator('.modal-head h2');
    this.본문 = this.창.locator('.modal-body');
    this.닫기x = this.창.locator('.modal-x');
    this.바닥 = this.창.locator('.modal-foot');
  }

  버튼(이름: string): Locator {
    return this.바닥.getByRole('button', { name: 이름, exact: true });
  }

  제목이(글: string): Locator {
    return this.page.getByRole('dialog').filter({ has: this.page.locator('.modal-head h2', { hasText: 글 }) });
  }

  async 닫힐때까지(): Promise<void> {
    await this.page.getByRole('dialog').first().waitFor({ state: 'detached' });
  }
}
