import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 이메일뉴스레터화면 {
  static readonly 주소 = '/admin/email_subscriptions';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 시작하기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.시작하기 = this.틀.본문.getByRole('link', { name: '시작하기', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(이메일뉴스레터화면.주소);
    await this.틀.제목.waitFor();
  }
}
