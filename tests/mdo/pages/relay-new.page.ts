import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 릴레이추가화면 {
  static readonly 주소 = '/admin/relays/new';

  readonly 틀: 관리틀;
  readonly 주소칸: Locator;
  readonly 저장하고활성화: Locator;
  readonly 설명: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.주소칸 = this.틀.본문.getByRole('textbox', { name: '릴레이 서버의 inbox URL' });
    this.저장하고활성화 = this.틀.본문.getByRole('button', { name: '저장하고 활성화', exact: true });
    this.설명 = this.틀.본문.getByText('활성화 되면, 이 릴레이의 모든 공개 게시물을 구독하고 이 서버의 공개 게시물을 전송하게 됩니다.', { exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(릴레이추가화면.주소);
    await this.저장하고활성화.waitFor();
  }

  async 저장누르기(주소: string): Promise<void> {
    await this.주소칸.fill(주소);
    await Promise.all([this.page.waitForEvent('load'), this.저장하고활성화.click()]);
    await this.틀.제목.waitFor();
  }
}
