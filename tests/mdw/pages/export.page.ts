import type { Download, Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 내보내기화면 {
  static readonly 주소 = '/settings/export';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 표: Locator;
  readonly 아카이브요청: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '내보내기', level: 1 });
    this.표 = this.본문.getByRole('table');
    this.아카이브요청 = this.본문.getByRole('link', { name: '아카이브 요청하기' }).or(this.본문.getByRole('button', { name: '아카이브 요청하기' })).first();
  }

  행(이름: string): Locator {
    return this.표.getByRole('row').filter({ has: this.page.getByRole('rowheader', { name: 이름, exact: true }) });
  }

  내려받기(이름: string, 형식: 'CSV' | 'JSON'): Locator {
    return this.행(이름).getByRole('link', { name: 형식 });
  }

  링크(형식: 'CSV' | 'JSON'): Locator {
    return this.표.getByRole('link', { name: 형식 }).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(내보내기화면.주소);
    await this.표.waitFor();
  }

  async 팔로우CSV받기(): Promise<Download> {
    const 받음 = this.page.waitForEvent('download');
    await this.내려받기('팔로우', 'CSV').click();
    return 받음;
  }

  async 아카이브요청누르기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.아카이브요청.click();
    });
    await this.제목.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }
}
