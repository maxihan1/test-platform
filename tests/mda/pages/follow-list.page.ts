import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 스크롤해서찾기, 요소안에서밀기, 줄찾기 } from '@platform/kit/parts';

import { 앱id, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 팔로우목록화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/@qa_user0';
  static readonly 화면제목 = 부모안클래스('toolbar', 'android.widget.TextView', 0);
  static readonly 부제 = 부모안클래스('toolbar', 'android.widget.TextView', 1);
  static readonly 계정이름 = 앱id('username');
  static readonly 줄버튼 = 앱id('button');
  static readonly 목록 = 앱id('list');
  static readonly 뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 팔로우목록화면.계정이름, 시간);
  }

  async 화면제목읽기(): Promise<string> {
    return 글읽기(this.driver, 팔로우목록화면.화면제목);
  }

  async 부제읽기(): Promise<string> {
    return 글읽기(this.driver, 팔로우목록화면.부제);
  }

  async 계정이름들(): Promise<string[]> {
    return 글자들(this.driver, 팔로우목록화면.계정이름);
  }

  async 줄버튼글들(): Promise<string[]> {
    return 글자들(this.driver, 팔로우목록화면.줄버튼);
  }

  async 줄버튼읽기(아이디: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, `@${아이디}`, { 목록: 'list' });
    return 줄.$(팔로우목록화면.줄버튼).getText();
  }

  async 목록위로밀기(): Promise<void> {
    await 요소안에서밀기(this.driver, 팔로우목록화면.목록, '위');
  }

  async 계정까지굴리기(아이디: string): Promise<void> {
    await 스크롤해서찾기(this.driver, `@${아이디}`, { 목록: 'list' });
  }

  async 뒤로가기(): Promise<void> {
    await 누르기(this.driver, 팔로우목록화면.뒤로);
  }
}
