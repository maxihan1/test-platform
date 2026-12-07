import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 사용자명규칙편집화면 {
  static readonly 주소 = '/admin/username_blocks/:번호/edit';

  readonly 틀: 관리틀;
  readonly 비교방식: Locator;
  readonly 저장: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.비교방식 = this.틀.본문.getByRole('combobox', { name: '비교 방식' });
    this.저장 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 비교방식바꿔저장(방식: string): Promise<void> {
    await this.비교방식.selectOption({ label: 방식 });
    await Promise.all([this.page.waitForEvent('load'), this.저장.click()]);
    await this.틀.제목.waitFor();
  }
}
