import type { Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 팔로우추천화면계정 {
  static readonly 주소 = '/admin/follow_recommendations';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
  }

  async 열기(): Promise<void> {
    await this.page.goto(팔로우추천화면계정.주소);
    await this.틀.제목.waitFor();
  }
}
