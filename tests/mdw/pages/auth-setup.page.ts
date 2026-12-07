import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 수신함확인화면 {
  static readonly 주소 = '/auth/setup';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 펼침: Locator;
  readonly 이메일: Locator;
  readonly 다시보내기: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '수신함 확인하기' });
    this.펼침 = this.본문.getByText('링크를 못 받으셨나요?');
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.다시보내기 = this.본문.getByRole('button', { name: /^확인 링크 다시 보내기/ });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(수신함확인화면.주소);
    await this.제목.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.제목.waitFor();
  }

  async 펼치기(): Promise<void> {
    await this.펼침.click();
    await this.이메일.waitFor();
  }

  async 다시보내기누르기(): Promise<void> {
    await this.펼치기();
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname.startsWith('/auth/confirmation'));
    await this.다시보내기.click();
    await 응답;
    await this.page.waitForLoadState('load');
    await this.제목.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 시계걸고열기(): Promise<void> {
    await this.page.clock.install();
    await this.page.goto(수신함확인화면.주소);
    await this.제목.waitFor();
  }

  async 기다렸다다시보내기(): Promise<void> {
    await this.펼치기();
    if (await this.다시보내기.isDisabled()) await this.page.clock.runFor(10 * 60 * 1000);
    await 화면바뀔때까지(this.page, async () => {
      await this.다시보내기.click();
    });
    await this.제목.waitFor();
  }

  async 다시보내기비활성(): Promise<boolean> {
    await this.펼치기();
    return this.다시보내기.isDisabled();
  }
}
