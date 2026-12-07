import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 계정조치화면 {
  static readonly 주소 = '/admin/accounts/:번호/action/new';

  readonly 틀: 관리틀;
  readonly 경고틀선택: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.경고틀선택 = this.틀.본문.getByRole('combobox', { name: '경고 틀 사용하기', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(`${계정조치화면.주소.replace(':번호', 번호)}?type=none`);
    await this.경고틀선택.waitFor();
  }

  async 경고틀글(): Promise<string[]> {
    return (await this.경고틀선택.getByRole('option').allInnerTexts()).map((글) => 글.trim());
  }
}
