import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 신고상세화면계정 {
  static readonly 주소 = '/admin/reports/:번호';

  readonly 틀: 관리틀;
  readonly 사용자지정: Locator;
  readonly 미해결로표시: Locator;
  readonly 상태칸: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.사용자지정 = this.틀.본문.getByRole('link', { name: '사용자 지정', exact: true });
    this.미해결로표시 = this.틀.본문.getByRole('link', { name: '미해결로 표시', exact: true });
    this.상태칸 = this.틀.본문.getByText('상태', { exact: true }).first();
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(신고상세화면계정.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  번호(): string {
    return /\/admin\/reports\/(\d+)/.exec(new URL(this.page.url()).pathname)?.[1] ?? '';
  }

  글자(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  async 상태(): Promise<string> {
    const 글 = await this.상태칸.evaluate((e) => {
      let 묶음 = e.parentElement;
      while (묶음 !== null && 묶음.innerText.trim() === '상태') 묶음 = 묶음.parentElement;
      return 묶음?.innerText ?? '';
    });
    return 글.replace(/^상태\s*/, '').trim();
  }

  async 사용자지정누르기(): Promise<void> {
    await this.사용자지정.click();
    await this.page.waitForURL((u) => /\/action\/new$/.test(u.pathname));
    await this.틀.제목.waitFor();
  }

  async 컬렉션추가누르기(): Promise<void> {
    const 지금 = this.page.url();
    await this.틀.본문.getByRole('link', { name: '신고에 더 추가하기', exact: true }).first().click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  async 미해결로표시누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.미해결로표시.click()]);
    await this.틀.제목.waitFor();
  }
}
