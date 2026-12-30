import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나, 요소안에서밀기, 줄찾기 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 굴려서찾았나, 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';

export type 알림탭 = '모든 것' | '멘션';

const 탭id: Record<알림탭, { 탭: string; 글: string }> = {
  '모든 것': { 탭: 'all_tab', 글: 'all_text' },
  멘션: { 탭: 'mentions_tab', 글: 'mentions_text' },
};

const 목록안 = (자식: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(${자식})`;

export class 알림화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/알림';
  static readonly 목록 = 'list';
  static readonly 목록주소 = 앱id('list');
  static readonly 탭줄 = 앱id('tabbar_inner');
  static readonly 모두읽음 = 앱id('mark_all_read');
  static readonly 제외조건 = 앱id('filters');
  static readonly 필터링줄제목 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/title")`);
  static readonly 필터링줄부제 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/subtitle")`);
  static readonly 알림글들 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/text")`);
  static readonly 알림버튼 = 목록안(`new UiSelector().resourceId("${꾸러미}:id/button")`);
  static readonly 빈안내 = 앱id('empty_text');
  static readonly 오류문구 = 앱id('error_text');
  static readonly 다시시도 = 앱id('error_retry');

  readonly 탭: 하단탭;

  constructor(private readonly driver: AppDriver) {
    this.탭 = new 하단탭(driver);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림화면.탭줄, 시간);
  }

  async 열기(): Promise<void> {
    await this.탭.누르기('알림');
    if (!(await this.떴나())) throw new Error('하단 [알림] 탭을 눌렀지만 [모든 것] · [멘션] 탭 줄이 안 떴다');
  }

  async 열고탭줄보이기(): Promise<void> {
    await this.탭.누르기('알림');
    for (let 번 = 0; 번 < 3; 번 += 1) {
      if (await this.떴나(번 === 0 ? 5_000 : 3_000)) return;
      if (await 뜰때까지(this.driver, 알림화면.목록주소, 5_000)) await 요소안에서밀기(this.driver, 알림화면.목록주소, '아래');
    }
    if (!(await this.떴나(3_000))) throw new Error('하단 [알림] 탭을 누르고 목록을 아래로 당겼지만 [모든 것] · [멘션] 탭 줄이 안 떴다');
  }

  async 탭보이나(탭: 알림탭, 시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 앱id(탭id[탭].탭), 시간);
  }

  async 탭글읽기(탭: 알림탭): Promise<string> {
    return 글읽기(this.driver, 앱id(탭id[탭].글));
  }

  async 탭누르기(탭: 알림탭): Promise<void> {
    await 누르기(this.driver, 앱id(탭id[탭].탭));
    if (!(await this.탭선택됐나(탭))) throw new Error(`[${탭}] 탭을 눌렀지만 선택 상태가 안 됐다`);
  }

  async 탭선택됐나(탭: 알림탭): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 앱id(탭id[탭].탭), 10_000))) return false;
    return (await this.driver.$(앱id(탭id[탭].탭)).getAttribute('selected')) === 'true';
  }

  async 모두읽음누르기(): Promise<void> {
    await 누르기(this.driver, 알림화면.모두읽음);
  }

  async 제외조건이름읽기(시간 = 10_000): Promise<string> {
    if (!(await 뜰때까지(this.driver, 알림화면.제외조건, 시간))) return '';
    return (await this.driver.$(알림화면.제외조건).getAttribute('content-desc')) ?? '';
  }

  async 제외조건누르기(): Promise<void> {
    await 누르기(this.driver, 알림화면.제외조건);
    if (!(await 뜰때까지(this.driver, 'id=android:id/button1', 15_000))) throw new Error('[알림 제외 조건...] 버튼을 눌렀지만 창의 [저장] 버튼이 안 떴다');
  }

  async 필터링줄보이나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림화면.필터링줄제목, 시간);
  }

  async 필터링줄제목읽기(): Promise<string> {
    return 글읽기(this.driver, 알림화면.필터링줄제목);
  }

  async 필터링줄부제읽기(): Promise<string> {
    return 글읽기(this.driver, 알림화면.필터링줄부제);
  }

  async 필터링줄누르기(): Promise<void> {
    await 누르기(this.driver, 알림화면.필터링줄제목);
    if (!(await 뜰때까지(this.driver, 앱id('btn_allow'), 15_000))) throw new Error('[필터링된 알림] 줄을 눌렀지만 요청 줄의 허용 버튼이 안 떴다');
  }

  async 맨위로굴리기(횟수 = 3): Promise<void> {
    for (let 번 = 0; 번 < 횟수; 번 += 1) await 요소안에서밀기(this.driver, 알림화면.목록주소, '아래');
  }

  async 당겨서새로고침(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 알림화면.목록주소, 15_000))) throw new Error('알림 목록이 안 보여 당겨서 새로고침을 못 한다');
    await 요소안에서밀기(this.driver, 알림화면.목록주소, '아래');
  }

  async 아래로굴리기(): Promise<void> {
    await 요소안에서밀기(this.driver, 알림화면.목록주소, '위');
  }

  async 알림뜰때까지(글자: string, 최대 = 10): Promise<boolean> {
    return 굴려서찾았나(this.driver, 글자, { 목록: 알림화면.목록, 최대 });
  }

  async 보이는알림글들(): Promise<string[]> {
    return 글자들(this.driver, 알림화면.알림글들);
  }

  async 보이는알림글모두(최대 = 15): Promise<string[]> {
    return 부모안글자들(this.driver, 알림화면.목록, `new UiSelector().resourceId("${꾸러미}:id/text")`, 최대);
  }

  async 알림줄글읽기(글자: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, 글자, { 목록: 알림화면.목록 });
    const 글 = await 줄.$$(앱id('text')).getElements();
    return (글[0] ?? 줄).getText();
  }

  async 알림줄글자들(글자: string): Promise<string[]> {
    const 줄 = await 줄찾기(this.driver, 글자, { 목록: 알림화면.목록 });
    const 글: string[] = [];
    for (const 요소 of await 줄.$$('android.widget.TextView').getElements()) 글.push(await 요소.getText());
    if (글.length === 0) 글.push(await 줄.getText());
    return 글;
  }

  async 알림줄누르기(글자: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 글자, { 목록: 알림화면.목록 });
    const 글 = await 줄.$$(앱id('text')).getElements();
    await (글[0] ?? 줄).click();
  }

  async 중재알림보이나(문구: string): Promise<boolean> {
    return 보이나(this.driver, 목록안(`new UiSelector().resourceId("${꾸러미}:id/text").text(${JSON.stringify(문구)})`));
  }

  async 더학습하기글읽기(): Promise<string> {
    return 글읽기(this.driver, 알림화면.알림버튼);
  }

  async 더학습하기누르기(): Promise<void> {
    await 누르기(this.driver, 알림화면.알림버튼);
  }

  async 빈안내읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 알림화면.빈안내, 시간);
  }

  async 오류문구읽기(시간 = 15_000): Promise<string> {
    return 글읽기(this.driver, 알림화면.오류문구, 시간);
  }

  async 다시시도누르기(): Promise<void> {
    await 누르기(this.driver, 알림화면.다시시도);
  }
}
