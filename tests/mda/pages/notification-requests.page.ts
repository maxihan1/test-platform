import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 먼저뜨는것, 사라질때까지, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르고떠있는창글읽기, 못찾음인가, 앱id, 찾기오류다시던지기 } from '../helpers/app.helper.js';

export type 요청줄칸 = '아바타' | '표시이름' | '계정' | '배지' | '허용' | '해제';

const 칸id: Record<요청줄칸, string> = { 아바타: 'ava', 표시이름: 'name', 계정: 'username', 배지: 'badge', 허용: 'btn_allow', 해제: 'btn_mute' };

export class 알림요청화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/필터링된 알림';
  static readonly 목록 = 'list';
  static readonly 허용버튼 = 앱id('btn_allow');
  static readonly 목록끝 = 앱id('end_mark');
  static readonly 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().className("android.widget.TextView"))`;
  static readonly 뒤로 = '~상위 메뉴로 이동';
  static readonly 계정알림뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림요청화면.허용버튼, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 알림요청화면.제목);
  }

  private async 줄(글자: string): Promise<앱요소> {
    return 줄찾기(this.driver, 글자, { 목록: 알림요청화면.목록 });
  }

  private async 칸(글자: string, 칸: 요청줄칸): Promise<앱요소 | undefined> {
    const 찾은 = await (await this.줄(글자)).$$(앱id(칸id[칸])).getElements();
    return 찾은[0];
  }

  async 칸보이나(글자: string, 칸: 요청줄칸): Promise<boolean> {
    try {
      const 요소 = await this.칸(글자, 칸);
      return 요소 !== undefined && (await 요소.isDisplayed());
    } catch (err) {
      if (못찾음인가(err)) return false;
      return 찾기오류다시던지기(err, '알림 요청 줄 찾기');
    }
  }

  async 칸글읽기(글자: string, 칸: '표시이름' | '계정' | '배지'): Promise<string> {
    const 요소 = await this.칸(글자, 칸);
    if (요소 === undefined) throw new Error(`"${글자}" 요청 줄에 ${칸} 칸이 없다`);
    return 요소.getText();
  }

  async 허용누르기(글자: string): Promise<void> {
    const 요소 = await this.칸(글자, '허용');
    if (요소 === undefined) throw new Error(`"${글자}" 요청 줄에 허용 버튼이 없다`);
    await 요소.click();
  }

  async 해제누르기(글자: string): Promise<void> {
    const 요소 = await this.칸(글자, '해제');
    if (요소 === undefined) throw new Error(`"${글자}" 요청 줄에 해제 버튼이 없다`);
    await 요소.click();
  }

  async 줄누르기(글자: string): Promise<void> {
    const 이름 = await this.칸(글자, '표시이름');
    await (이름 ?? (await this.줄(글자))).click();
    await 사라질때까지(this.driver, 알림요청화면.허용버튼, 15_000);
  }

  async 허용누르고떠있는글읽기(글자: string, 조각: string): Promise<string> {
    return 누르고떠있는창글읽기(this.driver, () => this.허용누르기(글자), 조각);
  }

  async 해제누르고떠있는글읽기(글자: string, 조각: string): Promise<string> {
    return 누르고떠있는창글읽기(this.driver, () => this.해제누르기(글자), 조각);
  }

  async 뒤로누르기(): Promise<void> {
    const 뜬것 = await 먼저뜨는것(this.driver, { 목록: 알림요청화면.뒤로, 계정: 알림요청화면.계정알림뒤로 }, 15_000);
    if (뜬것 === undefined) throw new Error('[알림 요청] 화면의 [상위 메뉴로 이동] · [뒤로 가기] 버튼이 15000ms 안에 안 보인다');
    await this.driver.$(뜬것 === '목록' ? 알림요청화면.뒤로 : 알림요청화면.계정알림뒤로).click();
  }
}
