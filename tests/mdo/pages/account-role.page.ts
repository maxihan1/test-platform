import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 역할변경화면 {
  static readonly 주소 = '/admin/users/:번호/role';

  readonly 틀: 관리틀;
  readonly 역할선택: Locator;
  readonly 저장: Locator;
  readonly 역할관리링크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.역할선택 = this.틀.본문.getByRole('combobox', { name: '역할', exact: true });
    this.저장 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
    this.역할관리링크 = this.틀.본문.getByRole('link', { name: '사용자 역할 관리', exact: true });
  }

  async 주소열기(주소: string): Promise<number> {
    const 응답 = await this.page.goto(주소);
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  async 그려질때까지(): Promise<void> {
    await this.역할선택.waitFor();
  }

  async 선택지들(): Promise<string[]> {
    return (await this.역할선택.getByRole('option').allInnerTexts()).map((t) => t.trim());
  }

  async 역할저장(이름: string): Promise<void> {
    await this.역할선택.selectOption({ label: 이름 });
    await Promise.all([this.page.waitForEvent('load'), this.저장.click()]);
    await this.틀.제목.waitFor();
  }

  글자(글: string): Locator {
    return this.page.getByText(글).first();
  }
}
