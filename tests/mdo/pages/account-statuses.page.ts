import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 계정게시물화면 {
  static readonly 주소 = '/admin/accounts/:번호/statuses';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;
  readonly 다음쪽: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
    this.다음쪽 = this.틀.본문.getByRole('link', { name: '다음', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(계정게시물화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 주소열기(번호: string): Promise<number> {
    const 응답 = await this.page.goto(계정게시물화면.주소.replace(':번호', 번호));
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  필터(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  async 그려질때까지(): Promise<void> {
    await this.표.줄들.first().waitFor();
  }

  async 다음쪽가기(): Promise<void> {
    const 지금 = this.page.url();
    await this.다음쪽.click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.그려질때까지();
  }

  시각링크(줄: Locator): Locator {
    return 줄.getByRole('link').filter({ has: this.page.getByRole('time') });
  }

  async 첫글열기(): Promise<string> {
    await this.그려질때까지();
    const 줄 = this.표.줄들.first();
    const 본문글 = (await 줄.getByRole('paragraph').first().innerText()).trim();
    await this.시각링크(줄).first().click();
    await this.page.waitForURL((u) => /\/statuses\/\d+$/.test(u.pathname));
    await this.틀.제목.waitFor();
    return 본문글;
  }

  async 첫글체크(): Promise<string> {
    await this.그려질때까지();
    const 줄 = this.표.줄들.first();
    const 본문글 = (await 줄.getByRole('paragraph').first().innerText()).trim();
    await 줄.getByRole('checkbox').first().check();
    return 본문글;
  }

  async 신고만누르기(): Promise<void> {
    await this.표.버튼('신고').click();
  }

  async 신고누르기(): Promise<void> {
    await this.표.버튼누르기('신고');
    await this.틀.제목.waitFor();
  }
}
