import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 승인된앱화면 {
  static readonly 주소 = '/oauth/authorized_applications';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 삭제들: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '승인된 응용프로그램', level: 1 });
    this.삭제들 = this.본문.getByRole('link', { name: '삭제' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  앱이름(이름: string): Locator {
    return this.본문.getByText(이름, { exact: true }).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(승인된앱화면.주소);
    await this.제목.waitFor();
  }

  async 하나뿐인앱삭제(): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.삭제들.first().click();
    });
    await this.제목.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }
}
