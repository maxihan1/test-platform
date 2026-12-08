import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나, 줄찾기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기 } from '../helpers/app.helper.js';

export class 필터목록화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/필터';
  static readonly 제목 = 목록안글자('필터', 'toolbar');
  static readonly 추가버튼 = 앱id('fab');
  static readonly 편집저장 = 앱id('save');
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터목록화면.제목, 시간);
  }

  async 추가버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 필터목록화면.추가버튼, 시간);
  }

  async 필터보이나(제목: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자(제목), 시간) : 보이나(this.driver, 목록안글자(제목));
  }

  async 필터상태읽기(제목: string): Promise<string> {
    const 줄 = await 줄찾기(this.driver, 제목, { 목록: 'list' });
    return 줄.$(앱id('subtitle')).getText();
  }

  async 필터수세기(제목: string): Promise<number> {
    return (await 글자들(this.driver, 앱id('title'))).filter((글) => 글 === 제목).length;
  }

  async 필터누르기(제목: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(제목));
    if (!(await 뜰때까지(this.driver, 필터목록화면.편집저장, 10_000))) throw new Error(`필터 "${제목}" 줄을 눌렀지만 필터 편집 화면이 안 떴다`);
  }

  async 추가누르기(): Promise<void> {
    await 누르기(this.driver, 필터목록화면.추가버튼);
    if (!(await 뜰때까지(this.driver, 필터목록화면.편집저장, 10_000))) throw new Error('[필터 추가]를 눌렀지만 필터 추가 화면이 안 떴다');
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 필터목록화면.위로);
  }
}
