import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 계정조치화면 {
  static readonly 주소 = '/admin/accounts/:번호/action/new';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 메일알림: Locator;
  readonly 조치취하기버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.메일알림 = this.틀.본문.getByRole('checkbox', { name: '이메일로 사용자에게 알리기', exact: true });
    this.조치취하기버튼 = this.틀.본문.getByRole('button', { name: '조치 취하기', exact: true });
  }

  async 열기(번호: string, 종류: string): Promise<void> {
    await this.page.goto(`${계정조치화면.주소.replace(':번호', 번호)}?type=${종류}`);
    await this.틀.제목.waitFor();
  }

  조치(이름: string): Locator {
    return this.틀.본문.getByRole('radio', { name: new RegExp(`^${이름} `) });
  }

  async 조치취하기(이름: string): Promise<void> {
    await this.조치(이름).check();
    if (await this.메일알림.isChecked()) await this.메일알림.uncheck();
    await Promise.all([this.page.waitForURL((u) => !u.pathname.endsWith('/action/new') && !u.pathname.endsWith('/action')), this.조치취하기버튼.click()]);
    await this.틀.제목.waitFor();
  }
}
