import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 앱id, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 목록타임라인화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/개발 소식';
  static readonly 화면제목 = 부모안클래스('toolbar', 'android.widget.TextView', 0);
  static readonly 구성원버튼 = '~리스트 구성원';
  static readonly 관리버튼 = '~목록 관리';
  static readonly 편집이름칸 = 앱id('edit');
  static readonly 뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록타임라인화면.구성원버튼, 시간);
  }

  async 화면제목읽기(): Promise<string> {
    return 글읽기(this.driver, 목록타임라인화면.화면제목);
  }

  async 구성원버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록타임라인화면.구성원버튼, 시간);
  }

  async 관리버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록타임라인화면.관리버튼, 시간);
  }

  async 구성원누르기(): Promise<void> {
    await 누르기(this.driver, 목록타임라인화면.구성원버튼);
  }

  async 관리누르기(): Promise<void> {
    await 누르기(this.driver, 목록타임라인화면.관리버튼);
    if (!(await 뜰때까지(this.driver, 목록타임라인화면.편집이름칸, 10_000))) throw new Error('목록 타임라인 [목록 관리]를 눌렀지만 목록 이름 입력칸이 안 떴다');
  }

  async 뒤로가기(): Promise<void> {
    await 누르기(this.driver, 목록타임라인화면.뒤로);
  }
}
