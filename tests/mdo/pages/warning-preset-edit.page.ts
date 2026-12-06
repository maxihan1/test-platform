import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 경고프리셋편집화면 {
  static readonly 주소 = '/admin/warning_presets/:번호/edit';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 텍스트칸: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.텍스트칸 = this.틀.본문.getByRole('textbox', { name: '프리셋 텍스트', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(경고프리셋편집화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }
}
