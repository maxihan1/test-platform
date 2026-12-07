import type { Locator, Page } from '@playwright/test';

import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 필터게시물화면 {
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 제거: Locator;
  readonly 체크칸들: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: /^필터링된 게시물/, level: 1 });
    this.제거 = this.본문.getByRole('button', { name: '필터에서 제거' });
    this.체크칸들 = this.본문.getByRole('checkbox');
  }

  글(글자: string): Locator {
    return this.본문.getByText(글자).first();
  }

  async 열기(필터번호: string): Promise<void> {
    await this.page.goto(`/filters/${필터번호}/statuses`);
    await this.제목.waitFor();
  }

  async 첫글제거(): Promise<void> {
    await this.체크칸들.nth(1).check();
    await 화면바뀔때까지(this.page, async () => {
      await this.제거.click();
    });
  }

  async 다시열기(필터번호: string): Promise<void> {
    await this.page.goto(`/filters/${필터번호}/statuses`);
    await this.본문.waitFor();
  }
}
