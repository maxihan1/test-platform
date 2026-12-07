import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 대시보드규칙경고화면 {
  static readonly 주소 = '/admin/dashboard';

  readonly 틀: 관리틀;
  readonly 규칙경고: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.규칙경고 = this.틀.본문.getByText('아직 서버 규칙을 정하지 않았습니다.');
  }

  async 열기(): Promise<void> {
    await this.page.goto(대시보드규칙경고화면.주소);
    await this.틀.제목.waitFor();
  }
}
