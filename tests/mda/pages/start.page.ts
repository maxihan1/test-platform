import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 움직이는화면에서 } from '@platform/kit/parts';

import { 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';
import { 서버고르기화면 } from './server-pick.page.js';
import { 서버규칙화면 } from './server-rules.page.js';

export class 시작화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap';
  static readonly 기본서버버튼 = 앱id('btn_join_default_server');
  static readonly 다른서버버튼 = 앱id('btn_get_started');
  static readonly 더알아보기버튼 = 앱id('btn_learn_more');
  static readonly 로그인버튼 = 앱id('btn_log_in');
  static readonly 시트글들 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().className("android.widget.TextView"))';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 30_000): Promise<boolean> {
    return 움직이는화면에서(this.driver, async () => 뜰때까지(this.driver, 시작화면.다른서버버튼, 시간));
  }

  async 기본서버버튼읽기(시간 = 15_000): Promise<string> {
    return 움직이는화면에서(this.driver, async () => {
      if (!(await 뜰때까지(this.driver, 시작화면.기본서버버튼, 시간))) return '';
      return this.driver.$(시작화면.기본서버버튼).getText();
    });
  }

  async 기본서버버튼누르기(): Promise<void> {
    await this.눌러두기(시작화면.기본서버버튼, '기본 서버');
  }

  async 기본서버로규칙열기(시간 = 20_000): Promise<void> {
    await this.기본서버버튼누르기();
    if (!(await new 서버규칙화면(this.driver).떴나(시간))) throw new Error(`기본 서버 버튼을 누른 뒤 ${String(시간)}ms 안에 [서버 규칙] 화면이 안 떴다`);
  }

  async 다른서버고르기열기(시간 = 20_000): Promise<void> {
    await this.눌러두기(시작화면.다른서버버튼, '다른 서버 선택하기');
    if (!(await new 서버고르기화면(this.driver).가입경로떴나(시간))) throw new Error(`가입 경로 서버 고르기 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 로그인열기(시간 = 20_000): Promise<void> {
    await this.눌러두기(시작화면.로그인버튼, '로그인');
    if (!(await new 서버고르기화면(this.driver).로그인경로떴나(시간))) throw new Error(`로그인 경로 [돌아오신 것을 환영합니다] 화면이 ${String(시간)}ms 안에 안 떴다`);
  }

  async 더알아보기열기(시간 = 15_000): Promise<string[]> {
    await this.눌러두기(시작화면.더알아보기버튼, '더 알아보기');
    return this.더알아보기시트글들(시간);
  }

  async 더알아보기시트글들(시간 = 15_000): Promise<string[]> {
    return 움직이는화면에서(this.driver, async () => {
      if (!(await 뜰때까지(this.driver, 시작화면.시트글들, 시간))) return [];
      return 부모안글자들(this.driver, 'android:id/content', 'new UiSelector().className("android.widget.TextView")');
    });
  }

  private async 눌러두기(주소: string, 이름: string, 시간 = 15_000): Promise<void> {
    await 움직이는화면에서(this.driver, async () => {
      if (!(await 뜰때까지(this.driver, 주소, 시간))) throw new Error(`시작 화면 [${이름}] 버튼이 ${String(시간)}ms 안에 안 보인다`);
      await this.driver.$(주소).click();
    });
  }
}
