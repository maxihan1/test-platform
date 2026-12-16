import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 줄찾기 } from '@platform/kit/parts';

import { 글읽기, 앱id, 목록안글자, 누르기 } from '../helpers/app.helper.js';

export class 리스트구성원화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/리스트 구성원';
  static readonly 제목 = 목록안글자('리스트 구성원', 'toolbar');
  static readonly 추가버튼 = '~구성원 추가';
  static readonly 옵션더보기 = '~옵션 더보기';
  static readonly 계정이름 = 앱id('username');
  static readonly 뒤로 = '~뒤로 가기';
  static readonly 선택모드제목 = 'id=android:id/action_bar_title';
  static readonly 선택모드닫기버튼 = 'id=android:id/action_mode_close_button';
  static readonly 선택삭제버튼 = '~삭제';
  static readonly 확인창제목 = 앱id('title');
  static readonly 확인창취소 = 'id=android:id/button2';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 리스트구성원화면.제목, 시간);
  }

  async 추가버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 리스트구성원화면.추가버튼, 시간);
  }

  async 추가누르기(): Promise<void> {
    await 누르기(this.driver, 리스트구성원화면.추가버튼);
  }

  async 옵션더보기보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 리스트구성원화면.옵션더보기, 시간);
  }

  async 옵션더보기누르기(): Promise<void> {
    await 누르기(this.driver, 리스트구성원화면.옵션더보기);
  }

  async 구성원들(시간 = 10_000): Promise<string[]> {
    await 뜰때까지(this.driver, 리스트구성원화면.계정이름, 시간);
    return 글자들(this.driver, 리스트구성원화면.계정이름);
  }

  async 구성원누르기(아이디: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(`@${아이디}`));
  }

  async 구성원옵션누르기(아이디: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, `@${아이디}`, { 목록: 'list' });
    await 줄.$('~추가 옵션').click();
  }

  async 뒤로가기(): Promise<void> {
    await 누르기(this.driver, 리스트구성원화면.뒤로);
  }

  async 선택모드제목읽기(): Promise<string> {
    return 글읽기(this.driver, 리스트구성원화면.선택모드제목);
  }

  async 선택삭제누르기(): Promise<void> {
    await 누르기(this.driver, 리스트구성원화면.선택삭제버튼);
  }

  async 확인창제목읽기(): Promise<string> {
    return 글읽기(this.driver, 리스트구성원화면.확인창제목);
  }

  async 확인창취소누르기(): Promise<void> {
    await 누르기(this.driver, 리스트구성원화면.확인창취소);
  }

  async 선택모드닫기(): Promise<void> {
    await 누르기(this.driver, 리스트구성원화면.선택모드닫기버튼);
  }
}
