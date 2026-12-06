import type { Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 처벌상세화면 {
  static readonly 주소 = '/disputes/strikes/:번호';

  readonly 틀: 관리틀;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
  }

  async 본문글(): Promise<string> {
    return this.틀.본문.innerText();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }
}
