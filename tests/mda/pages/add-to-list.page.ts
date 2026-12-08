import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 보이나 } from '@platform/kit/parts';

import { 목록안글자, 목록안글자포함, 누르기, 글읽기 } from '../helpers/app.helper.js';
import { 부모안클래스 } from '../helpers/locator.helper.js';

export class 목록에추가화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/목록에 추가';
  static readonly 제목 = 목록안글자('목록에 추가', 'toolbar');
  static readonly 안내 = 부모안클래스('list', 'android.widget.TextView', 0);
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록에추가화면.제목, 시간);
  }

  async 안내읽기(): Promise<string> {
    return 글읽기(this.driver, 목록에추가화면.안내);
  }

  async 목록보이나(이름: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자(이름), 시간) : 보이나(this.driver, 목록안글자(이름));
  }

  async 목록누르기(이름: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(이름));
  }

  async 안내보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록안글자포함(글자), 시간);
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 목록에추가화면.위로);
  }
}
