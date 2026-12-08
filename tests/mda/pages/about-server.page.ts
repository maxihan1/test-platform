import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 요소안에서밀기 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';

export class 서버소개화면 {
  static readonly 주소 = 'app:.MainActivity/에 대해';
  static readonly 탭줄 = 앱id('tabbar');
  static readonly 탭이름 = `android=new UiSelector().resourceId("${꾸러미}:id/tabbar").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 글칸 = 'new UiSelector().className("android.widget.TextView")';
  static readonly 서버이름 = 앱id('real_title');
  static readonly 스크롤영역 = 앱id('scroller');
  static readonly 소개글 = `android=new UiSelector().resourceId("${꾸러미}:id/server_about").childSelector(new UiSelector().className("android.widget.TextView"))`;

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 서버소개화면.탭줄, 시간);
  }

  async 탭이름들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 서버소개화면.탭이름, 10_000))) return [];
    return 부모안글자들(this.driver, 'tabbar', 서버소개화면.글칸);
  }

  async 서버이름읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 서버소개화면.서버이름, 10_000))) return '';
    return this.driver.$(서버소개화면.서버이름).getText();
  }

  async 아래로굴리기(횟수 = 2): Promise<void> {
    for (let i = 0; i < 횟수; i++) await 요소안에서밀기(this.driver, 서버소개화면.스크롤영역, '위');
  }

  async 소개글자들(): Promise<string[]> {
    if (!(await 뜰때까지(this.driver, 서버소개화면.소개글, 10_000))) return [];
    return 부모안글자들(this.driver, 'server_about', 서버소개화면.글칸);
  }
}
