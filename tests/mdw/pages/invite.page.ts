import type { Locator, Page } from '@playwright/test';

export class 초대받은화면 {
  readonly 본문: Locator;
  readonly 초대한사람: Locator;
  readonly 가입양식: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.초대한사람 = this.본문.getByRole('link', { name: /@/ }).first();
    this.가입양식 = this.본문.getByRole('button', { name: '등록하기' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(주소: string): Promise<void> {
    await this.page.goto(new URL(주소).pathname);
    await this.본문.waitFor();
  }
}
