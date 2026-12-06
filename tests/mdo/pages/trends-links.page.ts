import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 유행링크화면 {
  static readonly 주소 = '/admin/trends/links';

  readonly 틀: 관리틀;
  readonly 언어필터: Locator;
  readonly 모두: Locator;
  readonly 허용된것만: Locator;
  readonly 발행처링크: Locator;
  readonly 비어있음: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.언어필터 = this.틀.본문.getByRole('combobox');
    this.모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.허용된것만 = this.틀.본문.getByRole('link', { name: '허용된 것만', exact: true });
    this.발행처링크 = this.틀.본문.getByRole('link', { name: '발행처', exact: true });
    this.비어있음 = this.틀.본문.getByText('아무 것도 없습니다!', { exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(유행링크화면.주소);
    await this.틀.제목.waitFor();
  }

  async 누르고이동(링크: Locator): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), 링크.click()]);
    await this.틀.제목.waitFor();
  }

  주소조건(이름: string): string {
    return new URL(this.page.url()).searchParams.get(이름) ?? '';
  }

  버튼(이름: string): Locator {
    return this.틀.본문.getByRole('button', { name: 이름, exact: true });
  }

  async 허용된것만에없는언어걸기(언어: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.허용된것만.click()]);
    const 지금 = new URL(this.page.url());
    지금.searchParams.set('locale', 언어);
    await this.page.goto(`${지금.pathname}${지금.search}`);
    await this.틀.제목.waitFor();
  }
}
