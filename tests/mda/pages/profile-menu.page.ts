import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 보이나, 사라질때까지, 요소안에서밀기 } from '@platform/kit/parts';

import { 누르고떠있는창글읽기, 누르기 } from '../helpers/app.helper.js';
import { 메뉴목록, 메뉴항목 } from '../helpers/locator.helper.js';

export class 프로필메뉴 {
  static readonly 주소 = 'app:.MainActivity/78bdad921534';
  static readonly 항목글 = 'id=android:id/title';
  static readonly 첫항목 = 메뉴항목('공유');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 프로필메뉴.첫항목, 시간);
  }

  async 항목글자들(): Promise<string[]> {
    return 글자들(this.driver, 프로필메뉴.항목글);
  }

  async 끝까지굴리기(): Promise<void> {
    if (await 보이나(this.driver, 메뉴목록)) await 요소안에서밀기(this.driver, 메뉴목록, '위');
  }

  async 항목보이나(글자: string, 시간 = 5_000): Promise<boolean> {
    if (await 뜰때까지(this.driver, 메뉴항목(글자), 시간)) return true;
    if (!(await 보이나(this.driver, 메뉴목록))) return false;
    await 요소안에서밀기(this.driver, 메뉴목록, '위');
    return 뜰때까지(this.driver, 메뉴항목(글자), 3_000);
  }

  async 항목누르기(글자: string): Promise<void> {
    if (!(await this.항목보이나(글자))) throw new Error(`프로필 메뉴에 "${글자}" 항목이 안 보인다`);
    await 누르기(this.driver, 메뉴항목(글자));
  }

  async 항목누르고떠있는글읽기(글자: string, 조각: string): Promise<string> {
    return 누르고떠있는창글읽기(this.driver, () => this.항목누르기(글자), 조각);
  }

  async 닫기(): Promise<void> {
    await this.driver.back();
    await 사라질때까지(this.driver, 프로필메뉴.항목글, 5_000);
  }
}
