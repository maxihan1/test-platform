import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 도메인차단추가화면계정 {
  static readonly 주소 = '/admin/domain_blocks/new';

  readonly 틀: 관리틀;
  readonly 도메인칸: Locator;
  readonly 차단추가: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.차단추가 = this.틀.본문.getByRole('button', { name: '차단 추가', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(도메인차단추가화면계정.주소);
    await this.틀.제목.waitFor();
  }

  async 추가(도메인: string): Promise<void> {
    await this.도메인칸.fill(도메인);
    await Promise.all([this.page.waitForEvent('load'), this.차단추가.click()]);
    await this.틀.제목.waitFor();
  }

  오류글(): Locator {
    return this.틀.알림.오류;
  }
}
