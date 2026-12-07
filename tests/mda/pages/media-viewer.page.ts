import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';

export type 뷰어하단버튼 = '답장' | '부스트' | '좋아요' | '북마크' | '공유';

const 하단버튼id: Record<뷰어하단버튼, string> = {
  답장: 'reply_btn',
  부스트: 'boost_btn',
  좋아요: 'favorite_btn',
  북마크: 'bookmark_btn',
  공유: 'share_btn',
};

export class 미디어뷰어화면 {
  static readonly 주소 = 'app:.MainActivity/공유';
  static readonly 덮개 = 앱id('photo_viewer_overlay');
  static readonly 뒤로버튼 = '~뒤로 가기';
  static readonly 다운로드버튼 = '~다운로드';
  static readonly 대체텍스트 = 앱id('alt_text');
  static readonly 일시정지버튼 = '~일시정지';
  static readonly 재생버튼 = '~재생';
  static readonly 진행막대 = 앱id('seekbar');
  static readonly 보기버튼 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().className("android.widget.Button").text("보기"))';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.덮개, 시간);
  }

  async 뒤로보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.뒤로버튼, 10_000);
  }

  async 다운로드보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.다운로드버튼, 10_000);
  }

  async 다운로드누르기(): Promise<void> {
    await 누르기(this.driver, 미디어뷰어화면.다운로드버튼);
  }

  async 대체텍스트보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.대체텍스트, 10_000);
  }

  async 대체텍스트읽기(): Promise<string> {
    return 글읽기(this.driver, 미디어뷰어화면.대체텍스트);
  }

  async 하단버튼보이나(이름: 뷰어하단버튼): Promise<boolean> {
    const 주소 = `android=new UiSelector().resourceId("${꾸러미}:id/post_actions").childSelector(new UiSelector().resourceId("${꾸러미}:id/${하단버튼id[이름]}"))`;
    return 뜰때까지(this.driver, 주소, 10_000);
  }

  async 뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 미디어뷰어화면.뒤로버튼);
  }

  async 일시정지보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.일시정지버튼, 시간);
  }

  async 일시정지누르기(): Promise<void> {
    await 누르기(this.driver, 미디어뷰어화면.일시정지버튼);
  }

  async 재생보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.재생버튼, 시간);
  }

  async 진행막대보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.진행막대, 시간);
  }

  async 보기버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 미디어뷰어화면.보기버튼, 시간);
  }
}
