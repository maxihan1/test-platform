import type { Locator, Page } from '@playwright/test';

export class 개인정보처리방침화면 {
  static readonly 주소 = '/privacy-policy';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 갱신일: Locator;
  readonly 방침본문: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '개인정보처리방침', level: 1 });
    this.갱신일 = this.본문.getByText(/에 마지막으로 업데이트됨/).first();
    this.방침본문 = this.본문.getByRole('paragraph').first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(개인정보처리방침화면.주소);
    await this.제목.waitFor();
  }
}
