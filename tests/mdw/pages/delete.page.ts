import type { Locator, Page } from '@playwright/test';

import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 계정삭제화면 {
  static readonly 주소 = '/settings/delete';

  readonly 본문: Locator;
  readonly 사용자명확인: Locator;
  readonly 암호: Locator;
  readonly 삭제: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.사용자명확인 = this.본문.getByRole('textbox').first();
    this.암호 = this.본문.getByRole('textbox', { name: '암호', exact: true });
    this.삭제 = this.본문.getByRole('button', { name: '계정 삭제' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(계정삭제화면.주소);
    await this.삭제.waitFor();
  }

  async 사용자명확인라벨(): Promise<string> {
    return this.사용자명확인.evaluate((el) => (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? '');
  }

  async 틀린암호로삭제(사용자명: string, 틀린암호: string): Promise<void> {
    await this.사용자명확인.fill(사용자명);
    await this.암호.fill(틀린암호);
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.삭제.click();
    });
    await this.본문.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }
}
