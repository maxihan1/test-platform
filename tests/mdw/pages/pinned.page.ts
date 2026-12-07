import type { Locator, Page } from '@playwright/test';

import { 글목록 } from '../components/status.component.js';

export class 고정글화면 {
  static readonly 주소 = '/pinned';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 글들: 글목록;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '고정된 게시물', level: 1 });
    this.글들 = new 글목록(page, this.본문);
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => /^\/api\/v1\/accounts\/\d+\/statuses$/.test(new URL(r.url()).pathname) && new URL(r.url()).searchParams.get('pinned') === 'true');
    await this.page.goto(고정글화면.주소);
    await 응답;
    await this.제목.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.제목.waitFor();
  }
}
