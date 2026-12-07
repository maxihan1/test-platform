import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 계정게시물상세화면 {
  static readonly 주소 = '/admin/accounts/:번호/statuses/:글번호';

  readonly 틀: 관리틀;

  constructor(page: Page) {
    this.틀 = new 관리틀(page);
  }

  제목(이름: string): Locator {
    return this.틀.본문.getByRole('heading', { name: 이름, exact: true });
  }

  정보줄(이름: string): Locator {
    return this.틀.본문.getByRole('rowheader', { name: 이름, exact: true });
  }

  줄이름(이름: string): Locator {
    return this.정보줄(이름).or(this.틀.본문.getByRole('columnheader', { name: 이름, exact: true }));
  }

  링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true }).first();
  }

  async 그려질때까지(): Promise<void> {
    await this.제목('메타데이터').waitFor();
  }
}
