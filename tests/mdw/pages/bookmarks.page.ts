import type { Locator, Page } from '@playwright/test';

import { 내비게이션 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 북마크화면 {
  static readonly 주소 = '/bookmarks';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 글들: 글목록;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '북마크', level: 1 });
    this.글들 = new 글목록(page, this.본문.getByRole('region', { name: '북마크' }));
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/bookmarks');
    await this.page.goto(북마크화면.주소);
    await 응답;
    await this.제목.waitFor();
  }
}
