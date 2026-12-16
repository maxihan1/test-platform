import type { Locator, Page } from '@playwright/test';

export class 쪽넘기기 {
  readonly 막대: Locator;
  readonly 이전: Locator;
  readonly 다음: Locator;
  readonly 쪽표시: Locator;

  constructor(page: Page) {
    this.막대 = page.locator('.ops-bar').filter({ has: page.getByRole('button', { name: '이전', exact: true }) });
    this.이전 = this.막대.getByRole('button', { name: '이전', exact: true });
    this.다음 = this.막대.getByRole('button', { name: '다음', exact: true });
    this.쪽표시 = this.막대.locator('span');
  }

  async 쪽이될때까지(번호: number): Promise<void> {
    await this.막대.locator('span', { hasText: new RegExp(`^${번호} / \\d+$`) }).waitFor();
  }
}
