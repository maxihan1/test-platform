import type { Locator, Page } from '@playwright/test';

import { 내비게이션 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 좋아요화면 {
  static readonly 주소 = '/favourites';

  readonly 메뉴: 내비게이션;
  readonly 글들: 글목록;
  readonly 제목: Locator;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.글들 = new 글목록(page, page.getByRole('main'));
    this.제목 = page.getByRole('main').getByRole('heading', { name: '좋아요' });
  }

  문구(글: string): Locator {
    return this.page.getByRole('main').getByText(글).first();
  }

  async 열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/favourites');
    await this.page.goto(좋아요화면.주소);
    await 응답;
    await this.제목.waitFor();
  }
}
