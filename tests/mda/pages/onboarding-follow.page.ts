import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from '../helpers/app.helper.js';
import { 제목줄 } from '../helpers/system.helper.js';
import { 프로필설정화면 } from './onboarding-profile.page.js';

export class 홈피드꾸미기화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/내게 맞는 홈 피드 꾸미기';
  static readonly 제목 = 제목줄();
  static readonly 안내 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().className("android.widget.TextView").instance(0))`;
  static readonly 목록 = 앱id('list');
  static readonly 모두팔로우버튼 = 앱id('btn_next');
  static readonly 다음버튼 = 앱id('btn_skip');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 20_000): Promise<boolean> {
    return 뜰때까지(this.driver, 홈피드꾸미기화면.다음버튼, 시간);
  }

  async 제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 홈피드꾸미기화면.제목, 10_000))) return '';
    return this.driver.$(홈피드꾸미기화면.제목).getText();
  }

  async 안내읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 홈피드꾸미기화면.안내, 10_000))) return '';
    return this.driver.$(홈피드꾸미기화면.안내).getText();
  }

  async 목록보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 홈피드꾸미기화면.목록, 10_000);
  }

  async 모두팔로우누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 홈피드꾸미기화면.모두팔로우버튼, 10_000))) throw new Error('[모두 팔로우] 버튼이 안 보인다');
    await this.driver.$(홈피드꾸미기화면.모두팔로우버튼).click();
  }

  async 다음누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 홈피드꾸미기화면.다음버튼, 10_000))) throw new Error('[내게 맞는 홈 피드 꾸미기] 화면 [다음] 버튼이 안 보인다');
    await this.driver.$(홈피드꾸미기화면.다음버튼).click();
  }

  async 다음눌러프로필설정열기(시간 = 15_000): Promise<void> {
    await this.다음누르기();
    if (!(await new 프로필설정화면(this.driver).떴나(시간))) throw new Error(`[다음]을 누른 뒤 ${String(시간)}ms 안에 [프로필 설정] 화면이 안 떴다`);
  }
}
