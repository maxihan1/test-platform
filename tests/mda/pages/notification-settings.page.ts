import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 사라질때까지, 스크롤해서찾기, 요소안에서밀기, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 계정줄, 굴려서찾았나, 글읽기, 꾸러미, 누르기, 목록안글자, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';

export type 알림종류 = '언급과 답장' | '부스트' | '좋아함' | '새 팔로워' | '투표' | '새로운 게시물' | '인용';

export class 알림설정화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/알림';
  static readonly 목록 = 'list';
  static readonly 목록주소 = 앱id('list');
  static readonly 일시중지스위치 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().className("android.widget.Switch"))`;
  static readonly 뒤로 = '~상위 메뉴로 이동';
  static readonly 창제목 = `android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 창선택지들 = 'android=new UiSelector().resourceId("android:id/select_dialog_listview").childSelector(new UiSelector().resourceId("android:id/text1"))';

  constructor(private readonly driver: AppDriver) {}

  static 창선택지(글자: string): string {
    return `android=new UiSelector().resourceId("android:id/select_dialog_listview").childSelector(new UiSelector().resourceId("android:id/text1").text(${JSON.stringify(글자)}))`;
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림설정화면.일시중지스위치, 시간);
  }

  async 홈에서열기(아이디: string): Promise<void> {
    await 누르기(this.driver, '~설정');
    await 누르기(this.driver, 목록안글자(계정줄(아이디)), 15_000);
    await 누르기(this.driver, 목록안글자('알림'), 15_000);
    if (!(await this.떴나())) throw new Error('[설정] > 계정 > [알림]을 눌렀지만 [모두 일시 중지] 스위치가 안 떴다');
  }

  private async 줄(이름: string): Promise<앱요소> {
    return 줄찾기(this.driver, 이름, { 목록: 알림설정화면.목록 });
  }

  async 항목보이나(이름: string): Promise<boolean> {
    return 굴려서찾았나(this.driver, 이름, { 목록: 알림설정화면.목록, 최대: 5 });
  }

  async 항목누르기(이름: string): Promise<void> {
    await (await 스크롤해서찾기(this.driver, 이름, { 목록: 알림설정화면.목록, 최대: 5 })).click();
  }

  async 부제읽기(이름: string): Promise<string> {
    const 부제 = await (await this.줄(이름)).$$(앱id('subtitle')).getElements();
    if (부제[0] === undefined) throw new Error(`[${이름}] 줄에 부제가 없다`);
    return 부제[0].getText();
  }

  async 체크됐나(이름: 알림종류): Promise<boolean> {
    const 줄 = await this.줄(이름);
    const 칸 = await 줄.$$('android.widget.CheckBox').getElements();
    return ((await (칸[0] ?? 줄).getAttribute('checked')) ?? '') === 'true';
  }

  async 체크누르기(이름: 알림종류): Promise<void> {
    const 전 = await this.체크됐나(이름);
    await (await this.줄(이름)).click();
    if (!(await 뜰때까지(this.driver, 알림설정화면.일시중지스위치, 5_000))) throw new Error(`[${이름}]을 누른 뒤 [알림] 설정 화면이 안 보인다`);
    if ((await this.체크됐나(이름)) === 전) throw new Error(`[${이름}] 체크가 바뀌지 않았다`);
  }

  async 일시중지켜졌나(): Promise<boolean> {
    if (!(await this.떴나())) return false;
    return (await this.driver.$(알림설정화면.일시중지스위치).getAttribute('checked')) === 'true';
  }

  async 일시중지스위치누르기(): Promise<void> {
    await 누르기(this.driver, 알림설정화면.일시중지스위치);
  }

  async 창떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림설정화면.창선택지들, 시간);
  }

  async 창제목읽기(): Promise<string> {
    return 글읽기(this.driver, 알림설정화면.창제목);
  }

  async 창선택지글자들(): Promise<string[]> {
    if (!(await this.창떴나())) return [];
    return 부모안글자들(this.driver, 'android:id/select_dialog_listview', 'new UiSelector().resourceId("android:id/text1")');
  }

  async 창선택지누르기(글자: string): Promise<void> {
    await 누르기(this.driver, 알림설정화면.창선택지(글자));
    await 사라질때까지(this.driver, 알림설정화면.창선택지들, 10_000);
  }

  async 창닫기(): Promise<void> {
    await this.driver.back();
    await 사라질때까지(this.driver, 알림설정화면.창선택지들, 10_000);
  }

  async 맨위로굴리기(횟수 = 3): Promise<void> {
    for (let 번 = 0; 번 < 횟수; 번 += 1) await 요소안에서밀기(this.driver, 알림설정화면.목록주소, '아래');
  }

  async 화면글자들(): Promise<string[]> {
    const 글 = await 부모안글자들(this.driver, 알림설정화면.목록, 'new UiSelector().className("android.widget.TextView")');
    const 버튼 = await 부모안글자들(this.driver, 알림설정화면.목록, 'new UiSelector().className("android.widget.Button")');
    return [...글, ...버튼];
  }

  async 뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 알림설정화면.뒤로);
  }
}
