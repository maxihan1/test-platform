import type { Locator, Page } from '@playwright/test';

import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 앱승인화면 {
  static readonly 주소 = '/oauth/authorize';

  readonly 승인필요: Locator;
  readonly 권한검토: Locator;
  readonly 권한목록: Locator;
  readonly 승인: Locator;
  readonly 거부: Locator;
  readonly 로그인버튼: Locator;

  constructor(private readonly page: Page) {
    this.승인필요 = page.getByRole('heading', { name: '승인 필요' });
    this.권한검토 = page.getByRole('heading', { name: '권한 검토' });
    this.권한목록 = page.getByRole('listitem');
    this.승인 = page.getByRole('button', { name: '승인' });
    this.거부 = page.getByRole('button', { name: '거부' });
    this.로그인버튼 = page.getByRole('main').getByRole('button', { name: '로그인' });
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(클라이언트키: string): Promise<void> {
    await this.page.goto(`${앱승인화면.주소}?client_id=${encodeURIComponent(클라이언트키)}&redirect_uri=${encodeURIComponent('urn:ietf:wg:oauth:2.0:oob')}&response_type=code&scope=profile`);
    await this.page.getByRole('heading').first().waitFor();
  }

  async 승인누르기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.승인.click();
    });
  }

  async 거부누르기(): Promise<void> {
    const 거절 = this.page.waitForRequest((r) => r.method() === 'POST' || r.method() === 'DELETE');
    await this.거부.click();
    await 거절;
    await this.page.waitForLoadState('load');
  }
}
