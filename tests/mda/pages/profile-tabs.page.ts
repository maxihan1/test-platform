import type { AppDriver } from '@platform/kit/app';
import { 보이나, 뜰때까지 } from '@platform/kit/parts';

import { 목록안글자, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export type 탭스위치 = 'Media' | 'Include replies' | 'Featured';

const 스위치순서: Record<탭스위치, number> = { Media: 0, 'Include replies': 1, Featured: 2 };
const 스위치제목: Record<탭스위치, string> = { Media: '‘Media’ tab', 'Include replies': 'Include replies', Featured: '‘Featured’ tab' };

export class 프로필탭설정화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/Profile tab settings';
  static readonly 제목 = 목록안글자('Profile tab settings', 'toolbar');
  static readonly 안내 = 부모안클래스('list', 'android.widget.TextView', 5);
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  static 스위치(이름: 탭스위치): string {
    return 부모안클래스('list', 'android.widget.Switch', 스위치순서[이름]);
  }

  private async 제목줄스위치(이름: 탭스위치): Promise<string> {
    if (이름 !== 'Featured') return 프로필탭설정화면.스위치(이름);
    const 답글줄있음 = await 보이나(this.driver, 목록안글자(스위치제목['Include replies'], 'list'));
    return 부모안클래스('list', 'android.widget.Switch', 답글줄있음 ? 2 : 1);
  }

  async 제목줄스위치보이나(이름: 탭스위치, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, await this.제목줄스위치(이름), 시간);
  }

  async 제목줄스위치켜졌나(이름: 탭스위치): Promise<boolean> {
    if (!(await this.제목줄스위치보이나(이름, 10_000))) throw new Error(`[Profile tab settings] 화면에 [${스위치제목[이름]}] 스위치가 안 보여 켜짐을 읽을 수 없다`);
    return (await this.driver.$(await this.제목줄스위치(이름)).getAttribute('checked')) === 'true';
  }

  async 제목줄스위치누르기(이름: 탭스위치): Promise<void> {
    await 누르기(this.driver, await this.제목줄스위치(이름));
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필탭설정화면.제목, 시간);
  }

  async 스위치보이나(이름: 탭스위치, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필탭설정화면.스위치(이름), 시간);
  }

  async 스위치켜졌나(이름: 탭스위치): Promise<boolean> {
    if (!(await this.스위치보이나(이름, 10_000))) return false;
    return (await this.driver.$(프로필탭설정화면.스위치(이름)).getAttribute('checked')) === 'true';
  }

  async 스위치누르기(이름: 탭스위치): Promise<void> {
    await 누르기(this.driver, 프로필탭설정화면.스위치(이름));
  }

  async 안내읽기(): Promise<string> {
    return 글읽기(this.driver, 프로필탭설정화면.안내);
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 프로필탭설정화면.위로);
  }
}
