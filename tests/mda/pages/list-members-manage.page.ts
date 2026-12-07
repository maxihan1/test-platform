import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 보이나, 줄찾기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 구성원관리화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/리스트 구성원 관리';
  static readonly 제목 = 목록안글자('리스트 구성원 관리', 'toolbar');
  static readonly 단계글 = 부모안클래스('toolbar', 'android.widget.TextView', 1);
  static readonly 구성원추가 = '~구성원 추가';
  static readonly 빈안내 = 앱id('empty_text');
  static readonly 검색안내 = 앱id('empty_text_secondary');
  static readonly 완료버튼 = 앱id('btn_next');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 구성원관리화면.제목, 시간);
  }

  async 단계글읽기(): Promise<string> {
    return 글읽기(this.driver, 구성원관리화면.단계글);
  }

  async 빈안내읽기(): Promise<string> {
    return 글읽기(this.driver, 구성원관리화면.빈안내);
  }

  async 검색안내보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 구성원관리화면.검색안내, 시간);
  }

  async 완료보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 구성원관리화면.완료버튼, 시간);
  }

  async 완료누르기(): Promise<void> {
    await 누르기(this.driver, 구성원관리화면.완료버튼);
  }

  async 검색열기(): Promise<void> {
    await 누르기(this.driver, 구성원관리화면.구성원추가);
    if (!(await new 구성원검색화면(this.driver).떴나())) throw new Error('[구성원 추가]를 눌렀지만 사용자 검색 칸이 안 떴다');
  }

  async 구성원줄버튼글(사용자명: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, 사용자명, { 목록: 'list' });
    const 버튼 = (await 줄.$$(앱id('button')).getElements())[0];
    return 버튼 === undefined ? '' : 버튼.getText();
  }
}

export class 구성원검색화면 {
  static readonly 검색칸 = 'android=new UiSelector().resourceId("org.joinmastodon.android:id/toolbar").childSelector(new UiSelector().className("android.widget.EditText"))';
  static readonly 뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 구성원검색화면.검색칸, 시간);
  }

  async 검색어넣기(글: string): Promise<void> {
    const 칸 = await this.driver.$(구성원검색화면.검색칸);
    await 칸.waitForDisplayed({ timeout: 5_000 });
    await 칸.setValue(글);
  }

  async 검색칸읽기(): Promise<string> {
    return 글읽기(this.driver, 구성원검색화면.검색칸);
  }

  async 결과보이나(사용자명: string, 시간 = 10_000): Promise<boolean> {
    const 주소 = `android=new UiSelector().resourceId("org.joinmastodon.android:id/username").textContains("${사용자명}")`;
    return 시간 > 0 ? 뜰때까지(this.driver, 주소, 시간) : 보이나(this.driver, 주소);
  }

  async 추가누르기(사용자명: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 사용자명, { 목록: 'list' });
    const 버튼 = (await 줄.$$(앱id('button')).getElements())[0];
    if (버튼 === undefined) throw new Error(`${사용자명} 줄에 [추가] 버튼이 없다`);
    await 버튼.click();
  }

  async 뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 구성원검색화면.뒤로);
  }
}
