import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 유행게시물화면 {
  static readonly 주소 = '/admin/trends/statuses';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 언어필터: Locator;
  readonly 모두: Locator;
  readonly 허용된것만: Locator;
  readonly 비어있음: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.언어필터 = this.틀.본문.getByRole('combobox');
    this.모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.허용된것만 = this.틀.본문.getByRole('link', { name: '허용된 것만', exact: true });
    this.비어있음 = this.틀.본문.getByText('아무 것도 없습니다!', { exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(유행게시물화면.주소);
    await this.틀.제목.waitFor();
  }

  버튼(이름: string): Locator {
    return this.틀.본문.getByRole('button', { name: 이름, exact: true });
  }
}
