import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 발행처화면 {
  static readonly 주소 = '/admin/trends/links/publishers';

  readonly 틀: 관리틀;
  readonly 모두: Locator;
  readonly 승인됨: Locator;
  readonly 거부됨: Locator;
  readonly 대기중: Locator;
  readonly 유행링크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.승인됨 = this.틀.본문.getByRole('link', { name: '승인됨', exact: true });
    this.거부됨 = this.틀.본문.getByRole('link', { name: '거부됨', exact: true });
    this.대기중 = this.틀.본문.getByRole('link', { name: /^대기 중 \(\d+\)$/ });
    this.유행링크 = this.틀.본문.getByRole('link', { name: '유행하는 링크', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(발행처화면.주소);
    await this.틀.제목.waitFor();
  }

  async 누르고이동(링크: Locator): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), 링크.click()]);
    await this.틀.제목.waitFor();
  }

  주소조건(이름: string): string {
    return new URL(this.page.url()).searchParams.get(이름) ?? '';
  }
}
