import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';

export class 별칭화면 {
  static readonly 주소 = '/settings/aliases';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 핸들칸: Locator;
  readonly 표: Locator;
  readonly 연결끊기들: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.핸들칸 = this.본문.getByRole('textbox', { name: '기존 계정의 핸들' });
    this.표 = this.본문.getByRole('table');
    this.연결끊기들 = this.표.getByRole('link', { name: '별칭 연결 끊기' });
  }

  줄(핸들: string | RegExp): Locator {
    return this.표.getByRole('row').filter({ hasText: 핸들 });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(별칭화면.주소);
    await this.표.waitFor();
  }
}
