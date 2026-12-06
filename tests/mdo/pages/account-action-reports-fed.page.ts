import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 조치취하기화면 {
  static readonly 주소 = '/admin/accounts/:번호/action/new';

  readonly 틀: 관리틀;
  readonly 조치취하기: Locator;

  constructor(page: Page) {
    this.틀 = new 관리틀(page);
    this.조치취하기 = this.틀.본문.getByRole('button', { name: '조치 취하기', exact: true });
  }
}
