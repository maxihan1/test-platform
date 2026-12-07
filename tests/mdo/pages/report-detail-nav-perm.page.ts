import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 신고처리화면 {
  static readonly 주소 = '/admin/reports/:번호';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 해결로표시: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.해결로표시 = this.틀.본문.getByRole('link', { name: '해결로 표시', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(신고처리화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 해결로표시선택(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.해결로표시.first().click()]);
    await this.틀.제목.waitFor();
  }
}
