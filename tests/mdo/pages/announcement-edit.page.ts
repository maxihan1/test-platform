import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 공지편집화면 {
  static readonly 주소 = '/admin/announcements/:번호/edit';

  readonly 틀: 관리틀;
  readonly 공지칸: Locator;
  readonly 발행일정칸: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.공지칸 = this.틀.본문.getByRole('textbox', { name: '공지사항', exact: true });
    this.발행일정칸 = this.틀.본문.getByRole('textbox', { name: '발행 일정', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(공지편집화면.주소.replace(':번호', 번호));
    await this.공지칸.waitFor();
  }

  async 넣기(칸: Locator, 값: string): Promise<void> {
    await 칸.fill(값);
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.제목.waitFor();
  }
}
