import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 계정관계화면 {
  static readonly 주소 = '/admin/accounts/:번호/relationships';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(계정관계화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 팔로워열기(번호: string): Promise<void> {
    await this.page.goto(`${계정관계화면.주소.replace(':번호', 번호)}?relationship=followed_by`);
    await this.틀.제목.waitFor();
  }

  필터(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }
}
