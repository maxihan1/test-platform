import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 감사로그화면 {
  static readonly 주소 = '/admin/action_logs';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 동작필터: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.동작필터 = this.틀.본문.getByRole('combobox').filter({ has: page.getByRole('option', { name: '역할 생성', exact: true }) });
  }

  async 열기(): Promise<void> {
    await this.page.goto(감사로그화면.주소);
    await this.틀.제목.waitFor();
  }

  async 동작선택(이름: string): Promise<void> {
    await Promise.all([this.page.waitForURL((u) => u.searchParams.get('action_type') !== null), this.동작필터.selectOption({ label: 이름 })]);
    await this.틀.제목.waitFor();
  }

  기록(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }
}
