import type { Locator, Page } from '@playwright/test';

import { 오류화면 } from '../components/error-page.component.js';

export class 사이드킥화면 {
  static readonly 주소 = '/sidekiq';

  readonly 오류: 오류화면;
  readonly 사이드킥머리: Locator;
  readonly 응답화면: Locator;

  constructor(private readonly page: Page) {
    this.오류 = new 오류화면(page);
    this.사이드킥머리 = page.getByRole('link', { name: 'Sidekiq', exact: true });
    this.응답화면 = this.오류.제목.or(this.사이드킥머리).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(사이드킥화면.주소);
    await this.응답화면.waitFor();
  }
}
