import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 규칙수정화면 {
  static readonly 주소 = '/admin/rules/:번호/edit';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 규칙칸: Locator;
  readonly 번역추가: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.규칙칸 = this.틀.본문.getByRole('textbox', { name: '규칙', exact: true });
    this.번역추가 = this.틀.본문.getByRole('link', { name: '번역 추가', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(규칙수정화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }
}
