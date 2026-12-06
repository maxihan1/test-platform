import type { Locator, Page } from '@playwright/test';

export class 웹홈화면계정 {
  static readonly 주소 = '/home';

  readonly 글칸: Locator;
  readonly 공개범위: Locator;
  readonly 게시: Locator;

  constructor(private readonly page: Page) {
    this.글칸 = page.getByRole('textbox', { name: '지금 무슨 생각을 하고 있나요?', exact: true });
    this.공개범위 = page.getByRole('button', { name: /^공개, / });
    this.게시 = page.getByRole('button', { name: '게시', exact: true });
  }

  private 좁은화면(): boolean {
    return (this.page.viewportSize()?.width ?? 1280) < 768;
  }

  async 열기(): Promise<void> {
    await this.page.goto(this.좁은화면() ? '/publish' : 웹홈화면계정.주소);
    await this.글칸.waitFor();
  }

  글(글: string): Locator {
    return this.page.getByRole('article').filter({ hasText: 글 });
  }

  공개범위표시(글: string, 이름: string): Locator {
    return this.글(글).getByRole('img', { name: 이름, exact: true });
  }

  async 글쓰기(글: string): Promise<void> {
    await this.공개범위.waitFor();
    await this.글칸.fill(글);
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/statuses');
    await this.게시.click();
    await 응답;
    if (this.좁은화면()) await this.page.goto(웹홈화면계정.주소);
    await this.글(글).first().waitFor();
  }
}
