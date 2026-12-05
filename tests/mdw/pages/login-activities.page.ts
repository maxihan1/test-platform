import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';

export class 인증이력화면 {
  static readonly 주소 = '/settings/login_activities';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '인증 이력', level: 1 });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(인증이력화면.주소);
    await this.제목.waitFor();
  }

  줄(글: string): Locator {
    return this.본문.getByText(글).first();
  }
}
