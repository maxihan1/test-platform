import type { Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 계정게시물화면 {
  static readonly 주소 = '/admin/accounts/:번호/statuses';

  readonly 틀: 관리틀;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }
}
