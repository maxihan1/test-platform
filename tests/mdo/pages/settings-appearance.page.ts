import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버설정외관화면 {
  static readonly 주소 = '/admin/settings/appearance';

  readonly 틀: 관리틀;
  readonly 기본테마선택: Locator;
  readonly 사용자CSS칸: Locator;
  readonly 마스코트: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.기본테마선택 = this.틀.본문.getByRole('combobox', { name: '기본 테마', exact: true });
    this.사용자CSS칸 = this.틀.본문.getByRole('textbox', { name: '사용자 정의 CSS', exact: true });
    this.마스코트 = this.틀.본문.getByRole('button', { name: '사용자 정의 마스코트 (legacy)', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버설정외관화면.주소);
    await this.틀.제목.waitFor();
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.알림.모두.first().waitFor();
  }
}
