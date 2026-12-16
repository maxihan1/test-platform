import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 두번누르기, 보이나, 줄찾기, 칸비우기, 칸에적기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 목록안글자포함, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 필터편집화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/필터 편집';
  static readonly 저장버튼 = 앱id('save');
  static readonly 화면제목 = 부모안클래스('toolbar', 'android.widget.TextView', 0);
  static readonly 제목칸 = 앱id('edit');
  static readonly 경고스위치 = 부모안클래스('list', 'android.widget.Switch', 0);
  static readonly 삭제줄 = 목록안글자('필터 삭제');
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터편집화면.저장버튼, 시간);
  }

  async 화면제목읽기(): Promise<string> {
    return 글읽기(this.driver, 필터편집화면.화면제목);
  }

  async 저장보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터편집화면.저장버튼, 시간);
  }

  async 저장누르기(): Promise<void> {
    await 누르기(this.driver, 필터편집화면.저장버튼);
  }

  async 저장두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 필터편집화면.저장버튼, 10_000))) throw new Error('필터 편집 [저장] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(필터편집화면.저장버튼).getElement());
  }

  async 제목칸보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터편집화면.제목칸, 시간);
  }

  async 제목넣기(값: string): Promise<void> {
    await 칸에적기(await this.driver.$(필터편집화면.제목칸).getElement(), 값);
  }

  async 제목비우기(): Promise<void> {
    await 칸비우기(await this.driver.$(필터편집화면.제목칸).getElement());
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 필터편집화면.제목칸);
  }

  async 줄보이나(줄이름: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록안글자(줄이름), 시간);
  }

  async 줄요약읽기(줄이름: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, 줄이름, { 목록: 'list' });
    return 줄.$(앱id('subtitle')).getText();
  }

  async 줄누르기(줄이름: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 줄이름, { 목록: 'list' });
    await 줄.click();
  }

  async 경고스위치보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터편집화면.경고스위치, 시간);
  }

  async 경고스위치켜졌나(): Promise<boolean> {
    if (!(await this.경고스위치보이나(10_000))) return false;
    return (await this.driver.$(필터편집화면.경고스위치).getAttribute('checked')) === 'true';
  }

  async 경고스위치누르기(): Promise<void> {
    await 누르기(this.driver, 필터편집화면.경고스위치);
  }

  async 안내보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자포함(글자), 시간) : 보이나(this.driver, 목록안글자포함(글자));
  }

  async 삭제줄보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터편집화면.삭제줄, 시간);
  }

  async 삭제누르기(): Promise<void> {
    await 누르기(this.driver, 필터편집화면.삭제줄);
  }

  async 위뒤로누르기(): Promise<void> {
    await 누르기(this.driver, 필터편집화면.위로);
  }
}
