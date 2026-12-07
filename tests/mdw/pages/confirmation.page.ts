import type { Locator, Page } from '@playwright/test';

import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 확인링크화면 {
  static readonly 주소 = '/auth/confirmation/new';

  readonly 본문: Locator;
  readonly 이메일: Locator;
  readonly 다시보내기: Locator;
  readonly 등록하기: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.다시보내기 = this.본문.getByRole('button', { name: '확인 링크 다시 보내기' });
    this.등록하기 = this.본문.getByRole('link', { name: '등록하기' });
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(확인링크화면.주소);
    await this.다시보내기.waitFor();
  }

  async 다시보내기요청(이메일: string): Promise<void> {
    await this.이메일.fill(이메일);
    await 화면바뀔때까지(this.page, async () => {
      await this.다시보내기.click();
    });
    await this.본문.waitFor();
  }

  async 등록하기누르기(): Promise<void> {
    await this.등록하기.click();
    await this.page.getByRole('button', { name: '등록하기' }).waitFor();
  }
}
