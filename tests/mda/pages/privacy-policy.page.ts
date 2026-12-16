import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 보이나 } from '@platform/kit/parts';

import { 앱id } from '../helpers/app.helper.js';
import { 제목줄 } from '../helpers/system.helper.js';
import { 계정만들기화면 } from './signup.page.js';
import { 서버고르기화면 } from './server-pick.page.js';

export class 개인정보화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/당신의 개인정보';
  static readonly 제목 = 제목줄();
  static readonly 본문 = 앱id('text');
  static readonly 링크제목 = 앱id('title');
  static readonly 링크부제 = 앱id('subtitle');
  static readonly 비동의버튼 = 앱id('btn_back');
  static readonly 동의버튼 = 앱id('btn_next');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 될때까지(
      this.driver,
      async () =>
        (await 보이나(this.driver, 개인정보화면.동의버튼)) && (await 보이나(this.driver, 개인정보화면.비동의버튼)) && (await 보이나(this.driver, 개인정보화면.링크부제)),
      시간,
    );
  }

  async 제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.제목, 10_000))) return '';
    return this.driver.$(개인정보화면.제목).getText();
  }

  async 본문읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.본문, 10_000))) return '';
    return this.driver.$(개인정보화면.본문).getText();
  }

  async 링크제목들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.링크제목, 10_000))) return [];
    return 글자들(this.driver, 개인정보화면.링크제목);
  }

  async 링크부제들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.링크부제, 10_000))) return [];
    return 글자들(this.driver, 개인정보화면.링크부제);
  }

  async 동의버튼읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.동의버튼, 10_000))) return '';
    return this.driver.$(개인정보화면.동의버튼).getText();
  }

  async 비동의버튼읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.비동의버튼, 10_000))) return '';
    return this.driver.$(개인정보화면.비동의버튼).getText();
  }

  async 동의누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.동의버튼, 10_000))) throw new Error('[당신의 개인정보] 화면 [동의합니다] 버튼이 안 보인다');
    await this.driver.$(개인정보화면.동의버튼).click();
  }

  async 동의해서가입열기(시간 = 15_000): Promise<void> {
    await this.동의누르기();
    if (!(await new 계정만들기화면(this.driver).떴나(시간))) throw new Error(`[동의합니다]를 누른 뒤 ${String(시간)}ms 안에 [계정 만들기] 화면이 안 떴다`);
  }

  async 비동의누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 개인정보화면.비동의버튼, 10_000))) throw new Error('[당신의 개인정보] 화면 비동의 버튼이 안 보인다');
    await this.driver.$(개인정보화면.비동의버튼).click();
  }

  async 비동의해서서버고르기로(시간 = 15_000): Promise<void> {
    await this.비동의누르기();
    if (!(await new 서버고르기화면(this.driver).가입경로떴나(시간))) throw new Error(`비동의 버튼을 누른 뒤 ${String(시간)}ms 안에 가입 경로 서버 고르기 화면이 안 떴다`);
  }
}
