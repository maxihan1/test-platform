import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';

export class 해시태그타임라인화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/alt_button';
  static readonly 팔로우칸 = 앱id('follow_btn_wrap');
  static readonly 팔로우버튼 = `android=new UiSelector().resourceId("${꾸러미}:id/follow_btn_wrap").childSelector(new UiSelector().resourceId("${꾸러미}:id/profile_action_btn"))`;
  static readonly 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 요약 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/subtitle"))`;
  static readonly 옵션더보기 = '~옵션 더보기';
  static readonly 메뉴항목들 = 'id=android:id/title';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 해시태그타임라인화면.팔로우칸, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 해시태그타임라인화면.제목, 15_000);
  }

  async 요약읽기(): Promise<string> {
    return 글읽기(this.driver, 해시태그타임라인화면.요약, 15_000);
  }

  async 팔로우버튼읽기(): Promise<string> {
    return 글읽기(this.driver, 해시태그타임라인화면.팔로우버튼, 15_000);
  }

  async 메뉴열기(): Promise<void> {
    await 누르기(this.driver, 해시태그타임라인화면.옵션더보기);
    if (!(await 뜰때까지(this.driver, 해시태그타임라인화면.메뉴항목들, 10_000))) throw new Error('해시태그 타임라인 [추가 옵션] 메뉴가 안 떴다');
  }

  async 메뉴항목들읽기(): Promise<string[]> {
    return 글자들(this.driver, 해시태그타임라인화면.메뉴항목들);
  }
}
