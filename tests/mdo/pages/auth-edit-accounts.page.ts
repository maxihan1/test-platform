import type { Locator, Page } from '@playwright/test';

import { 알림 } from '../components/flash.component.js';

export class 계정설정화면계정 {
  static readonly 주소 = '/auth/edit';

  readonly 알림: 알림;
  readonly 제목: Locator;

  constructor(private readonly page: Page) {
    this.알림 = new 알림(page);
    this.제목 = page.getByRole('heading', { level: 1 }).first();
  }

  async 홈열기(): Promise<void> {
    await this.page.goto('/home');
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }
}
