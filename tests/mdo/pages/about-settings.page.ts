import type { Locator, Page } from '@playwright/test';

export class 정보페이지화면 {
  static readonly 주소 = '/about';

  readonly 서버규칙버튼: Locator;

  constructor(private readonly page: Page) {
    this.서버규칙버튼 = page.getByRole('button', { name: '서버 규칙', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(정보페이지화면.주소);
    await this.서버규칙버튼.waitFor();
  }

  async 첫화면열기(): Promise<boolean> {
    await this.page.goto('/');
    return this.서버규칙버튼.waitFor({ timeout: 10_000 }).then(
      () => true,
      () => false,
    );
  }

  규칙글(글: string): Locator {
    return this.page.getByText(글, { exact: true });
  }

  async 규칙펼치기(): Promise<void> {
    await this.서버규칙버튼.click();
  }

  async 규칙뜰때까지(글: string, 한도 = 20_000): Promise<boolean> {
    const 끝 = Date.now() + 한도;
    while (Date.now() < 끝) {
      if (await this.규칙글(글).waitFor({ timeout: 3_000 }).then(() => true, () => false)) return true;
      await this.열기();
      await this.규칙펼치기();
    }
    return false;
  }
}
