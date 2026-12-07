import type { Locator, Page } from '@playwright/test';

export class 단축키화면 {
  static readonly 주소 = '/keyboard-shortcuts';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 표: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '키보드 단축키', level: 1 });
    this.표 = this.본문.getByRole('table');
  }

  머리칸(이름: string): Locator {
    return this.표.getByRole('columnheader', { name: 이름, exact: true });
  }

  단축키줄(키: string): Locator {
    return this.표.getByRole('row').filter({ has: this.page.getByRole('cell', { name: 키, exact: true }) }).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(단축키화면.주소);
    await this.표.waitFor();
  }
}
