import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 두번누르기, 보이나, 줄찾기, 칸비우기, 칸에적기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기 } from '../helpers/app.helper.js';

export class 소개해시태그화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/Featured hashtags';
  static readonly 제목 = 목록안글자('Featured hashtags', 'toolbar');
  static readonly 추가버튼 = 목록안글자('Add hashtag');
  static readonly 위로 = '~상위 메뉴로 이동';
  static readonly 창제목 = 목록안글자('Add hashtag', 'toolbar');
  static readonly 창칸 = 앱id('edit');
  static readonly 창추가 = 목록안글자('추가', 'toolbar');
  static readonly 창뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 소개해시태그화면.제목, 시간);
  }

  async 추가버튼보이나(시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 소개해시태그화면.추가버튼, 시간) : 보이나(this.driver, 소개해시태그화면.추가버튼);
  }

  async 추가누르기(): Promise<void> {
    await 누르기(this.driver, 소개해시태그화면.추가버튼);
    if (!(await this.창떴나(10_000))) throw new Error('[Add hashtag]를 눌렀지만 해시태그 추가 창이 안 떴다');
  }

  async 해시태그보이나(태그: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자포함(태그), 시간) : 보이나(this.driver, 목록안글자포함(태그));
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 소개해시태그화면.위로);
  }

  async 창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 소개해시태그화면.창제목, 시간);
  }

  async 창칸넣기(값: string): Promise<void> {
    await 칸에적기(await this.driver.$(소개해시태그화면.창칸).getElement(), 값);
  }

  async 창칸비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(소개해시태그화면.창칸).getElement());
  }

  async 창칸읽기(): Promise<string> {
    return 글읽기(this.driver, 소개해시태그화면.창칸);
  }

  async 창추가보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 소개해시태그화면.창추가, 시간);
  }

  async 창추가켜졌나(): Promise<boolean> {
    if (!(await this.창추가보이나(10_000))) return false;
    return (await this.driver.$(소개해시태그화면.창추가).getAttribute('enabled')) === 'true';
  }

  async 창추가누르기(): Promise<void> {
    await 누르기(this.driver, 소개해시태그화면.창추가);
  }

  async 창추가두번누르기(): Promise<void> {
    if (!(await this.창추가보이나(10_000))) throw new Error('해시태그 추가 창 [추가] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(소개해시태그화면.창추가).getElement());
  }

  async 창뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 소개해시태그화면.창뒤로);
  }

  static readonly 삭제창제목 = 'android=new UiSelector().resourceId("org.joinmastodon.android:id/title").text("Remove hashtag?")';
  static readonly 삭제창제거 = 'id=android:id/button1';

  async 해시태그수(태그: string): Promise<number> {
    return (await this.driver.$$(`android=new UiSelector().resourceId("org.joinmastodon.android:id/title").text("${태그}")`).getElements()).length;
  }

  async 전체태그들(): Promise<string[]> {
    const 요소들 = await this.driver.$$('id=org.joinmastodon.android:id/title').getElements();
    const 글들: string[] = [];
    for (const 요소 of 요소들) {
      const 글 = await 요소.getText();
      if (글.startsWith('#')) 글들.push(글);
    }
    return 글들;
  }

  async 해시태그삭제누르기(태그: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 태그, { 목록: 'list' });
    const 버튼 = (await 줄.$$('~삭제').getElements())[0];
    if (버튼 === undefined) throw new Error(`${태그} 줄에 [삭제] 버튼이 없다`);
    await 버튼.click();
  }

  async 삭제창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 소개해시태그화면.삭제창제목, 시간);
  }

  async 삭제창제거누르기(): Promise<void> {
    await 누르기(this.driver, 소개해시태그화면.삭제창제거);
  }

  async 해시태그지우기(태그: string): Promise<void> {
    await this.해시태그삭제누르기(태그);
    if (!(await this.삭제창떴나())) throw new Error(`${태그} [삭제]를 눌렀지만 "Remove hashtag?" 창이 안 떴다`);
    await this.삭제창제거누르기();
    await 뜰때까지(this.driver, 소개해시태그화면.제목, 10_000);
  }

  async 해시태그더하기(태그: string): Promise<void> {
    await this.추가누르기();
    await this.창칸넣기(태그);
    await this.창추가누르기();
    if (!(await this.해시태그보이나(`#${태그}`, 15_000))) throw new Error(`#${태그} 를 추가했지만 목록에 안 보인다`);
  }
}
