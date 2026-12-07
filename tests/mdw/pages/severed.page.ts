import type { Locator, Page } from '@playwright/test';

export class 단절관계화면 {
  static readonly 주소 = '/severed_relationships';

  readonly 본문: Locator;
  readonly 제목: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '단절된 관계들', level: 1 });
  }

  열이름(이름: string): Locator {
    return this.본문.getByRole('columnheader', { name: 이름 }).or(this.본문.getByText(이름, { exact: true })).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(단절관계화면.주소);
    await this.제목.waitFor();
  }
}
