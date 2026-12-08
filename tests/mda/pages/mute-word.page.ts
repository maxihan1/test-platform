import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 보이나 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기, 글읽기 } from '../helpers/app.helper.js';

export class 뮤트단어화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/뮤트된 단어';
  static readonly 제목 = 목록안글자('뮤트된 단어', 'toolbar');
  static readonly 추가버튼 = 앱id('fab');
  static readonly 빈안내 = 앱id('empty_text');
  static readonly 옵션더보기 = '~옵션 더보기';
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 뮤트단어화면.제목, 시간);
  }

  async 추가버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 뮤트단어화면.추가버튼, 시간);
  }

  async 추가누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.추가버튼);
  }

  async 빈안내읽기(): Promise<string> {
    return 글읽기(this.driver, 뮤트단어화면.빈안내);
  }

  async 단어보이나(단어: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자(단어), 시간) : 보이나(this.driver, 목록안글자(단어));
  }

  async 단어누르기(단어: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(단어));
  }

  async 옵션더보기누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.옵션더보기);
  }

  async 위뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.위로);
  }

  static readonly 창제목 = 앱id('title');
  static readonly 단어칸 = 앱id('edit');
  static readonly 창확인 = 'id=android:id/button1';
  static readonly 창취소 = 'id=android:id/button2';
  static readonly 창삭제 = 'id=android:id/button3';
  static readonly 확인창문구 = 'id=android:id/message';
  static readonly 도움말 = '~도움말';

  async 단어창떴나(제목 = '뮤트할 단어 추가', 시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, `android=new UiSelector().resourceId("org.joinmastodon.android:id/title").text("${제목}")`, 시간);
  }

  async 단어창열기(): Promise<void> {
    await this.추가누르기();
    if (!(await this.단어창떴나())) throw new Error('[단어 추가]를 눌렀지만 [뮤트할 단어 추가] 창이 안 떴다');
  }

  async 단어칸넣기(글: string): Promise<void> {
    const 칸 = await this.driver.$(뮤트단어화면.단어칸);
    await 칸.waitForDisplayed({ timeout: 5_000 });
    await 칸.setValue(글);
  }

  async 단어칸읽기(): Promise<string> {
    return 글읽기(this.driver, 뮤트단어화면.단어칸);
  }

  async 도움말누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.도움말);
  }

  async 창확인켜졌나(): Promise<boolean> {
    return (await this.driver.$(뮤트단어화면.창확인).getAttribute('enabled')) === 'true';
  }

  async 창확인누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.창확인);
  }

  async 창취소누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.창취소);
  }

  async 창삭제누르기(): Promise<void> {
    await 누르기(this.driver, 뮤트단어화면.창삭제);
  }

  async 창글자보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().textContains("${글자}"))`, 시간);
  }

  async 단어수(단어: string): Promise<number> {
    return (await this.driver.$$(목록안글자(단어))).length;
  }
}
