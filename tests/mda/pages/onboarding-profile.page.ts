import type { AppDriver } from '@platform/kit/app';
import { 두번누르기, 될때까지, 뜰때까지, 보이나, 칸에적기 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from '../helpers/app.helper.js';
import { 제목줄 } from '../helpers/system.helper.js';

export class 프로필설정화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/프로필 설정';
  static readonly 제목 = 제목줄();
  static readonly 안내 = `android=new UiSelector().resourceId("${꾸러미}:id/scrollable_content").childSelector(new UiSelector().className("android.widget.TextView").instance(0))`;
  static readonly 헤더이미지 = '~헤더 이미지';
  static readonly 프로필이미지 = '~프로필 이미지';
  static readonly 자르기제목 = `android=new UiSelector().resourceId("${꾸러미}:id/overlay").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 자르기선택 = 앱id('btn_confirm');
  static readonly 자르기뒤로 = 앱id('btn_back');
  static readonly 이름칸 = 앱id('display_name');
  static readonly 자기소개칸 = 앱id('bio');
  static readonly 발견스위치 = `android=new UiSelector().resourceId("${꾸러미}:id/scrollable_content").childSelector(new UiSelector().className("android.widget.Switch"))`;
  static readonly 발견제목 = `android=new UiSelector().resourceId("${꾸러미}:id/scrollable_content").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 다음버튼 = 앱id('btn_next');
  static readonly 홈탭 = '~홈 타임라인';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 될때까지(this.driver, async () => (await 보이나(this.driver, 프로필설정화면.자기소개칸)) && (await 보이나(this.driver, 프로필설정화면.헤더이미지)), 시간);
  }

  async 제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.제목, 10_000))) return '';
    return this.driver.$(프로필설정화면.제목).getText();
  }

  async 안내읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.안내, 10_000))) return '';
    return this.driver.$(프로필설정화면.안내).getText();
  }

  async 헤더이미지보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필설정화면.헤더이미지, 10_000);
  }

  async 프로필이미지보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필설정화면.프로필이미지, 10_000);
  }

  async 이름칸보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필설정화면.이름칸, 10_000);
  }

  async 자기소개칸보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필설정화면.자기소개칸, 10_000);
  }

  async 발견스위치보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필설정화면.발견스위치, 10_000);
  }

  async 발견제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.발견제목, 10_000))) return '';
    return this.driver.$(프로필설정화면.발견제목).getText();
  }

  async 발견켜졌나(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.발견스위치, 10_000))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${프로필설정화면.발견스위치}`);
    return (await this.driver.$(프로필설정화면.발견스위치).getAttribute('checked')) === 'true';
  }

  async 발견스위치누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.발견스위치, 10_000))) throw new Error('[내 프로필을 발견 가능하도록 설정] 스위치가 안 보인다');
    await this.driver.$(프로필설정화면.발견스위치).click();
  }

  async 헤더이미지누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.헤더이미지, 10_000))) throw new Error('[헤더 이미지] 항목이 안 보인다');
    await this.driver.$(프로필설정화면.헤더이미지).click();
  }

  async 프로필이미지누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.프로필이미지, 10_000))) throw new Error('[프로필 이미지] 항목이 안 보인다');
    await this.driver.$(프로필설정화면.프로필이미지).click();
  }

  async 이름적기(이름: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.이름칸, 10_000))) throw new Error('[프로필 설정] 화면 [이름] 입력칸이 안 보인다');
    await 칸에적기(await this.driver.$(프로필설정화면.이름칸).getElement(), 이름);
  }

  async 이름읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.이름칸, 10_000))) return '';
    return this.driver.$(프로필설정화면.이름칸).getText();
  }

  async 다음누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.다음버튼, 10_000))) throw new Error('[프로필 설정] 화면 [다음] 버튼이 안 보인다');
    await this.driver.$(프로필설정화면.다음버튼).click();
  }

  async 다음두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.다음버튼, 10_000))) throw new Error('[프로필 설정] 화면 [다음] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(프로필설정화면.다음버튼).getElement());
  }

  async 다음눌러홈으로(시간 = 30_000): Promise<void> {
    await this.다음누르기();
    if (!(await 뜰때까지(this.driver, 프로필설정화면.홈탭, 시간))) throw new Error(`[다음]을 누른 뒤 ${String(시간)}ms 안에 [홈] 화면이 안 떴다`);
  }

  async 자르기제목읽기(시간 = 15_000): Promise<string> {
    if (!(await 뜰때까지(this.driver, 프로필설정화면.자르기제목, 시간))) return '';
    return this.driver.$(프로필설정화면.자르기제목).getText();
  }

  async 자르기선택보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필설정화면.자르기선택, 시간);
  }

  async 자르기뒤로누르기(): Promise<void> {
    if (await 뜰때까지(this.driver, 프로필설정화면.자르기뒤로, 5_000)) await this.driver.$(프로필설정화면.자르기뒤로).click();
  }
}
