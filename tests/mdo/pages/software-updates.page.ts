import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 업데이트화면 {
  static readonly 주소 = '/admin/software_updates';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 버전열: Locator;
  readonly 유형열: Locator;
  readonly 릴리스노트: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.버전열 = this.틀.본문.getByRole('columnheader', { name: '버전', exact: true });
    this.유형열 = this.틀.본문.getByRole('columnheader', { name: '유형', exact: true });
    this.릴리스노트 = this.틀.본문.getByRole('link', { name: '릴리스 노트', exact: true }).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(업데이트화면.주소);
    await this.틀.제목.waitFor();
  }
}
