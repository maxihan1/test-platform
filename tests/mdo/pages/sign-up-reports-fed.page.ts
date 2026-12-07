import type { Locator, Page } from '@playwright/test';

import { 알림 } from '../components/flash.component.js';

export class 가입화면 {
  static readonly 주소 = '/auth/sign_up';

  readonly 알림: 알림;
  readonly 본문: Locator;
  readonly 수락: Locator;
  readonly 사용자명: Locator;
  readonly 이메일: Locator;
  readonly 암호: Locator;
  readonly 암호확인: Locator;
  readonly 동의: Locator;
  readonly 등록하기: Locator;
  readonly 가입이유: Locator;
  private 연시각 = 0;

  constructor(private readonly page: Page) {
    this.알림 = new 알림(page);
    this.본문 = page.getByRole('main');
    this.수락 = this.본문.getByRole('button', { name: '수락', exact: true });
    this.사용자명 = this.본문.getByRole('textbox', { name: '사용자명' });
    this.이메일 = this.본문.getByRole('textbox', { name: '이메일 주소' });
    this.암호 = this.본문.getByRole('textbox', { name: '암호', exact: true });
    this.암호확인 = this.본문.getByRole('textbox', { name: '암호 다시 입력' });
    this.동의 = this.본문.getByRole('checkbox', { name: /동의합니다/ });
    this.등록하기 = this.본문.getByRole('button', { name: '등록하기', exact: true });
    this.가입이유 = this.본문.getByRole('textbox', { name: /가입하려는 이유/ });
  }

  async 열기(): Promise<void> {
    await this.page.goto(가입화면.주소);
    await this.수락.or(this.등록하기).first().waitFor();
    if (await this.수락.isVisible()) await Promise.all([this.page.waitForEvent('load'), this.수락.click()]);
    await this.등록하기.waitFor();
    this.연시각 = Date.now();
  }

  async 가입하기(아이디: string, 이메일: string, 암호: string): Promise<void> {
    await this.사용자명.fill(아이디);
    await this.이메일.fill(이메일);
    await this.암호.fill(암호);
    await this.암호확인.fill(암호);
    if (await this.가입이유.isVisible()) await this.가입이유.fill('자동 테스트 가입');
    await this.동의.check();
    while (Date.now() - this.연시각 < 3500) await new Promise((끝) => setTimeout(끝, 250));
    await Promise.all([this.page.waitForEvent('load'), this.등록하기.click()]);
  }

  오류문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 오류있나(): Promise<boolean> {
    const 칸오류 = await this.본문.evaluate((본문) => [...본문.getElementsByTagName('input')].some((칸) => 칸.getAttribute('aria-invalid') === 'true'));
    return 칸오류 || (await this.알림.오류.isVisible());
  }
}
