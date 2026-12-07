import type { Locator, Page } from '@playwright/test';

export class 오류화면 {
  readonly 제목: Locator;
  readonly 홈버튼: Locator;

  constructor(private readonly page: Page) {
    this.제목 = page.getByRole('main').getByRole('heading', { level: 1 });
    this.홈버튼 = page.getByRole('main').getByRole('link', { name: 'Go home' });
  }

  문구(글: string): Locator {
    return this.제목.filter({ hasText: 글 });
  }

  async 홈으로가기(): Promise<string> {
    const [응답] = await Promise.all([
      this.page.waitForResponse((r) => r.request().isNavigationRequest() && r.frame() === this.page.mainFrame()),
      this.홈버튼.click(),
    ]);
    await this.page.waitForLoadState('load');
    return new URL(응답.url()).pathname;
  }
}
