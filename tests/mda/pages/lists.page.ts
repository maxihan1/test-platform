import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나, 줄찾기 } from '@platform/kit/parts';

import { 앱id, 목록안글자, 누르기 } from '../helpers/app.helper.js';

export class 목록관리화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/목록 관리';
  static readonly 만들기버튼 = '~목록 만들기';
  static readonly 목록이름 = 앱id('title');
  static readonly 만들기단계버튼 = 앱id('btn_next');
  static readonly 구성원버튼 = '~리스트 구성원';
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록관리화면.만들기버튼, 시간);
  }

  async 만들기버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 목록관리화면.만들기버튼, 시간);
  }

  async 목록보이나(이름: string, 시간 = 5_000): Promise<boolean> {
    return 시간 > 0 ? 뜰때까지(this.driver, 목록안글자(이름), 시간) : 보이나(this.driver, 목록안글자(이름));
  }

  async 목록수세기(이름: string): Promise<number> {
    return (await 글자들(this.driver, 목록관리화면.목록이름)).filter((글) => 글 === 이름).length;
  }

  async 목록누르기(이름: string): Promise<void> {
    await 누르기(this.driver, 목록안글자(이름));
    if (!(await 뜰때까지(this.driver, 목록관리화면.구성원버튼, 10_000))) throw new Error(`목록 "${이름}" 줄을 눌렀지만 목록 타임라인이 안 떴다`);
  }

  async 옵션누르기(이름: string): Promise<void> {
    const 줄 = await 줄찾기(this.driver, 이름, { 목록: 'list' });
    await 줄.$('~추가 옵션').click();
  }

  async 만들기누르기(): Promise<void> {
    await 누르기(this.driver, 목록관리화면.만들기버튼);
    if (!(await 뜰때까지(this.driver, 목록관리화면.만들기단계버튼, 10_000))) throw new Error('[목록 만들기]를 눌렀지만 목록 만들기 화면이 안 떴다');
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, 목록관리화면.위로);
  }
}
