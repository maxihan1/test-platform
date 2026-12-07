import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 역할변경화면 {
  static readonly 주소 = '/admin/users/:번호/role';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 역할칸: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.역할칸 = this.틀.본문.getByRole('combobox', { name: '역할', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(역할변경화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 역할주기(이름: string): Promise<void> {
    await this.역할칸.selectOption({ label: 이름 });
    await Promise.all([this.page.waitForURL((u) => !u.pathname.endsWith('/role')), this.저장버튼.click()]);
    await this.틀.제목.waitFor();
  }
}
