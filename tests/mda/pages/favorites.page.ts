import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 요소안에서밀기 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 굴려서찾았나, 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';

export class 즐겨찾기화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/즐겨찾기';
  static readonly 목록 = 'list';
  static readonly 목록주소 = 앱id('list');
  static readonly 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().text("즐겨찾기"))`;
  static readonly 배너 = 앱id('banner_text');
  static readonly 뒤로 = '~뒤로 가기';
  static readonly 메뉴항목 = 'android=new UiSelector().resourceId("android:id/title").text("즐겨찾기")';

  readonly 탭: 하단탭;

  constructor(private readonly driver: AppDriver) {
    this.탭 = new 하단탭(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 즐겨찾기화면.제목, 시간);
  }

  async 내프로필에서열기(): Promise<void> {
    await this.탭.누르기('프로필');
    if (!(await 뜰때까지(this.driver, 앱id('profile_action_btn'), 15_000))) throw new Error('하단 [프로필] 탭을 눌렀지만 내 프로필 화면이 안 떴다');
    await 누르기(this.driver, 앱id('options_btn'));
    await 누르기(this.driver, 즐겨찾기화면.메뉴항목, 10_000);
    if (!(await this.떴나())) throw new Error('프로필 메뉴의 [즐겨찾기]를 눌렀지만 [즐겨찾기] 화면이 안 떴다');
  }

  async 배너읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 즐겨찾기화면.배너, 시간);
  }

  async 맨위로굴리기(횟수 = 3): Promise<void> {
    for (let 번 = 0; 번 < 횟수; 번 += 1) await 요소안에서밀기(this.driver, 즐겨찾기화면.목록주소, '아래');
  }

  async 글뜰때까지(글자: string, 최대 = 10): Promise<boolean> {
    return 굴려서찾았나(this.driver, 글자, { 목록: 즐겨찾기화면.목록, 최대 });
  }

  async 당겨서새로고침(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 즐겨찾기화면.목록주소, 15_000))) throw new Error('[즐겨찾기] 목록이 안 보여 당겨서 새로고침을 못 한다');
    await 요소안에서밀기(this.driver, 즐겨찾기화면.목록주소, '아래');
  }

  async 뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 즐겨찾기화면.뒤로);
  }
}
