import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 공지미리보기화면 {
  static readonly 주소 = '/admin/announcements/:번호/preview';

  readonly 틀: 관리틀;
  readonly 미리보기보내기: Locator;
  readonly 메일발송: Locator;
  readonly 공지사항으로돌아가기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.미리보기보내기 = this.틀.본문.getByRole('link', { name: /^미리보기를 .+에 보내기$/ });
    this.메일발송 = this.틀.본문.getByRole('link', { name: /^[\d,]+ 건의 메일 발송$/ });
    this.공지사항으로돌아가기 = this.틀.본문.getByRole('link', { name: '공지사항으로 돌아가기', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(공지미리보기화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 돌아가기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.공지사항으로돌아가기.click()]);
    await this.틀.제목.waitFor();
  }
}
