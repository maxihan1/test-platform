import type { Locator, Page } from '@playwright/test';

import { 요청없이끝났나, 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 로그인화면 {
  static readonly 주소 = '/auth/sign_in';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 이메일: Locator;
  readonly 암호: Locator;
  readonly 로그인: Locator;
  readonly 암호찾기: Locator;
  readonly 로고: Locator;
  readonly 이중인증코드: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 });
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.암호 = this.본문.getByRole('textbox', { name: '암호', exact: true });
    this.로그인 = this.본문.getByRole('button', { name: '로그인' });
    this.암호찾기 = this.본문.getByRole('link', { name: '암호를 잊었나요?' });
    this.로고 = page.getByRole('banner').getByRole('link', { name: 'Mastodon' });
    this.이중인증코드 = this.본문.getByRole('textbox', { name: '이중 인증 코드' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(로그인화면.주소);
    await this.로그인.waitFor();
  }

  async 주소열기(주소: string): Promise<void> {
    await this.page.goto(주소);
    await this.본문.waitFor();
  }

  async 입력(아이디: string | undefined, 암호: string | undefined): Promise<void> {
    if (아이디 === undefined || 암호 === undefined) throw new Error('로그인 계정 값이 비었다');
    await this.이메일.fill(아이디);
    await this.암호.fill(암호);
  }

  async 로그인누르기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.로그인.click();
    });
  }

  async 로그인하고결과기다리기(아이디: string | undefined, 암호: string | undefined): Promise<void> {
    await this.입력(아이디, 암호);
    await this.로그인누르기();
  }

  async 이중인증입력(코드: string): Promise<void> {
    await this.이중인증코드.fill(코드);
    await this.로그인누르기();
  }

  async 로고누르기(): Promise<void> {
    await this.로고.click();
    await this.page.waitForURL((u) => u.pathname !== 로그인화면.주소);
    await this.page.getByRole('navigation', { name: '메인' }).waitFor();
  }

  async 암호찾기누르기(): Promise<void> {
    await this.암호찾기.click();
    await this.page.getByRole('heading', { name: '암호 재설정' }).waitFor();
  }

  async 로그인하고요청없었나(): Promise<boolean> {
    return 요청없이끝났나(this.page, /^\/auth\/sign_in$/, async () => {
      await this.로그인.click();
    });
  }

  async 이메일만입력(아이디: string): Promise<void> {
    await this.이메일.fill(아이디);
  }

  async 쿠키비우고열기(): Promise<void> {
    await this.page.context().clearCookies();
    await this.열기();
  }

  async 로그인시도(): Promise<void> {
    const 문서 = this.page
      .waitForResponse((r) => r.request().resourceType() === 'document' && r.request().frame() === this.page.mainFrame(), { timeout: 5_000 })
      .then(() => true, () => false);
    await this.로그인.click();
    if (await 문서) await this.page.waitForLoadState('load');
    await this.본문.waitFor();
  }
}
