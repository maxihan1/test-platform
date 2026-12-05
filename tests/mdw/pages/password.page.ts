import type { Locator, Page } from '@playwright/test';

import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 암호재설정화면 {
  static readonly 주소 = '/auth/password/new';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 이메일: Locator;
  readonly 재설정: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '암호 재설정' });
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.재설정 = this.본문.getByRole('button', { name: '암호 재설정' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(암호재설정화면.주소);
    await this.재설정.waitFor();
  }

  async 재설정요청(이메일: string): Promise<void> {
    await this.이메일.fill(이메일);
    await 화면바뀔때까지(this.page, async () => {
      await this.재설정.click();
    });
    await this.본문.waitFor();
  }

  async 새암호주소열기(토큰: string): Promise<void> {
    await this.page.goto(`/auth/password/edit?reset_password_token=${encodeURIComponent(토큰)}`);
    await this.본문.waitFor();
  }
}
