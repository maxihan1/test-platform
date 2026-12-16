import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 칸에적기, 클립보드쓰기, 키누르기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기, 글읽기 } from '../helpers/app.helper.js';

export class 대체텍스트화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/대체 텍스트 추가';
  static readonly 제목 = 목록안글자('대체 텍스트 추가', 'toolbar');
  static readonly 도움말 = '~도움말';
  static readonly 사진 = 앱id('photo');
  static readonly 칸 = 앱id('edit');
  static readonly 뒤로 = '~뒤로 가기';
  static readonly 확대화면 = 앱id('photo_viewer_overlay');
  static readonly 도움말창제목 = 'android=new UiSelector().resourceId("org.joinmastodon.android:id/title").text("대체 텍스트란 무엇인가요?")';
  static readonly 창확인 = 'id=android:id/button1';
  static readonly 한번에 = 2_000;

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 대체텍스트화면.제목, 시간);
  }

  async 사진보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 대체텍스트화면.사진, 시간);
  }

  async 도움말보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 대체텍스트화면.도움말, 시간);
  }

  async 칸읽기(): Promise<string> {
    return 글읽기(this.driver, 대체텍스트화면.칸);
  }

  async 칸넣기(글: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, 대체텍스트화면.칸, 5_000))) throw new Error('대체 텍스트 입력칸이 안 보인다');
    const 칸 = await this.driver.$(대체텍스트화면.칸).getElement();
    if ([...글].length <= 대체텍스트화면.한번에) {
      await 칸에적기(칸, 글);
      return;
    }
    await 칸.clearValue();
    await 클립보드쓰기(this.driver, 글);
    await 칸.click();
    await 키누르기(this.driver, '붙여 넣기');
    const 길이 = [...글].length;
    await 될때까지(this.driver, async () => (await this.칸글자수()) >= 길이, 15_000);
  }

  async 칸글자수(): Promise<number> {
    return [...(await this.칸읽기())].length;
  }

  async 사진누르기(): Promise<void> {
    await 누르기(this.driver, 대체텍스트화면.사진);
  }

  async 확대화면떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 대체텍스트화면.확대화면, 시간);
  }

  async 도움말누르기(): Promise<void> {
    await 누르기(this.driver, 대체텍스트화면.도움말);
  }

  async 도움말창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 대체텍스트화면.도움말창제목, 시간);
  }

  async 창확인누르기(): Promise<void> {
    await 누르기(this.driver, 대체텍스트화면.창확인);
  }

  async 뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 대체텍스트화면.뒤로);
  }
}
