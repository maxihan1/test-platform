import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 두번누르기, 칸비우기, 칸에적기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 자기소개편집화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/Add bio';
  static readonly 화면제목 = 부모안클래스('toolbar', 'android.widget.TextView', 0);
  static readonly 입력칸 = 앱id('edit');
  static readonly 저장버튼 = 목록안글자('저장', 'toolbar');
  static readonly 뒤로 = '~뒤로 가기';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 자기소개편집화면.입력칸, 시간);
  }

  async 화면제목읽기(): Promise<string> {
    return 글읽기(this.driver, 자기소개편집화면.화면제목);
  }

  async 소개넣기(값: string): Promise<void> {
    await 칸에적기(await this.driver.$(자기소개편집화면.입력칸).getElement(), 값);
  }

  async 소개비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(자기소개편집화면.입력칸).getElement());
  }

  async 소개읽기(): Promise<string> {
    return 글읽기(this.driver, 자기소개편집화면.입력칸);
  }

  async 저장보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 자기소개편집화면.저장버튼, 시간);
  }

  async 저장켜졌나(): Promise<boolean> {
    if (!(await this.저장보이나(10_000))) throw new Error('[저장] 버튼이 안 보여 켜짐을 읽을 수 없다');
    return (await this.driver.$(자기소개편집화면.저장버튼).getAttribute('enabled')) === 'true';
  }

  async 저장누르기(): Promise<void> {
    await 누르기(this.driver, 자기소개편집화면.저장버튼);
  }

  async 저장두번누르기(): Promise<void> {
    if (!(await this.저장보이나(10_000))) throw new Error('자기소개 편집 [저장] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(자기소개편집화면.저장버튼).getElement());
  }

  async 위뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 자기소개편집화면.뒤로);
  }
}
