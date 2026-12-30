import type { Locator, Page } from '@playwright/test';

export class 로그인화면계정 {
  static readonly 주소 = '/auth/sign_in';

  readonly 제목: Locator;
  readonly 이메일: Locator;
  readonly 암호: Locator;
  readonly 로그인: Locator;

  constructor(private readonly page: Page) {
    this.제목 = page.getByRole('heading', { level: 1 }).first();
    this.이메일 = page.getByRole('textbox', { name: '이메일 주소', exact: true });
    this.암호 = page.getByRole('textbox', { name: '암호', exact: true });
    this.로그인 = page.getByRole('button', { name: '로그인', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(로그인화면계정.주소);
    await this.이메일.waitFor();
  }

  async 로그인하기(이메일: string, 암호: string): Promise<void> {
    await this.이메일.fill(이메일);
    await this.암호.fill(암호);
    await Promise.all([this.page.waitForEvent('load'), this.로그인.click()]);
  }

  async 화면글(): Promise<string> {
    return this.page.locator('body').innerText();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }
}
