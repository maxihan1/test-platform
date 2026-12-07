import type { AppDriver } from '@platform/kit/app';
import { 글자들, 길게누르기, 뜰때까지 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 앱id } from '../helpers/app.helper.js';
import { 시작화면 } from './start.page.js';

export class 계정전환시트 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/name';
  static readonly 계정추가 = 'android=new UiSelector().className("android.widget.TextView").text("계정 추가")';
  static readonly 모두로그아웃 = 'android=new UiSelector().className("android.widget.TextView").text("모든 계정 로그아웃하기")';
  static readonly 아바타 = 앱id('avatar');
  static readonly 이름 = 앱id('name');
  static readonly 사용자명 = 앱id('username');
  static readonly 선택표시 = 앱id('radiobtn');
  static readonly 계정줄 = 'android=new UiSelector().className("android.widget.RelativeLayout").checkable(true)';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 계정전환시트.모두로그아웃, 시간);
  }

  async 프로필탭에서열기(시간 = 15_000): Promise<void> {
    const 탭 = new 하단탭(this.driver);
    if (!(await 탭.보이나('프로필'))) throw new Error('하단 [프로필] 탭이 안 보인다');
    await 길게누르기(this.driver, 탭.주소('프로필'));
    if (!(await this.떴나(시간))) throw new Error(`[프로필] 탭을 길게 누른 뒤 ${String(시간)}ms 안에 계정 전환 시트가 안 떴다`);
  }

  async 사용자명들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 계정전환시트.사용자명, 10_000))) return [];
    return 글자들(this.driver, 계정전환시트.사용자명);
  }

  async 이름들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 계정전환시트.이름, 10_000))) return [];
    return 글자들(this.driver, 계정전환시트.이름);
  }

  async 아바타수(): Promise<number> {
    if (!(await 뜰때까지(this.driver, 계정전환시트.아바타, 10_000))) return 0;
    return (await this.driver.$$(계정전환시트.아바타).getElements()).length;
  }

  async 선택표시됐나(순서 = 0): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 계정전환시트.선택표시, 10_000))) return false;
    const 줄들 = await this.driver.$$(계정전환시트.계정줄).getElements();
    const 줄 = 줄들[순서];
    if (줄 === undefined) return false;
    return (await 줄.getAttribute('checked')) === 'true';
  }

  async 계정누르기(사용자명: string): Promise<void> {
    const 주소 = `android=new UiSelector().resourceId("org.joinmastodon.android:id/username").text(${JSON.stringify(사용자명)})`;
    if (!(await 뜰때까지(this.driver, 주소, 10_000))) throw new Error(`계정 전환 시트에 "${사용자명}" 줄이 안 보인다`);
    await this.driver.$(주소).click();
  }

  async 계정추가누르기(시간 = 30_000): Promise<void> {
    if (!(await 뜰때까지(this.driver, 계정전환시트.계정추가, 10_000))) throw new Error('계정 전환 시트 [계정 추가]가 안 보인다');
    await this.driver.$(계정전환시트.계정추가).click();
    if (!(await new 시작화면(this.driver).떴나(시간))) throw new Error(`[계정 추가]를 누른 뒤 ${String(시간)}ms 안에 시작 화면이 안 떴다`);
  }

  async 모두로그아웃누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 계정전환시트.모두로그아웃, 10_000))) throw new Error('계정 전환 시트 [모든 계정 로그아웃하기]가 안 보인다');
    await this.driver.$(계정전환시트.모두로그아웃).click();
  }
}
