import type { Locator, Page, Response } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 규칙추가화면 {
  static readonly 주소 = '/admin/rules/new';

  readonly 틀: 관리틀;
  readonly 규칙칸: Locator;
  readonly 추가버튼: Locator;
  readonly 목록제목: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.규칙칸 = this.틀.본문.getByRole('textbox', { name: '규칙', exact: true });
    this.추가버튼 = this.틀.본문.getByRole('button', { name: '규칙 추가', exact: true });
    this.목록제목 = page.getByRole('main').getByRole('heading', { level: 1, name: '서버 규칙', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(규칙추가화면.주소);
    await this.규칙칸.waitFor();
  }

  async 규칙넣기(글: string): Promise<void> {
    await this.규칙칸.fill(글);
  }

  async 제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.추가버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 규칙만들기(글: string): Promise<void> {
    await this.열기();
    await this.규칙넣기(글);
    await this.제출();
    await this.목록제목.waitFor();
  }

  async 두번눌러제출(): Promise<void> {
    const 응답들: Promise<Response | null>[] = [];
    const 듣기 = (요청: { method: () => string; response: () => Promise<Response | null> }): void => {
      if (요청.method() === 'POST') 응답들.push(요청.response());
    };
    this.page.on('request', 듣기);
    try {
      await this.추가버튼.dblclick();
      await this.목록제목.or(this.틀.알림.오류).first().waitFor();
      await Promise.all(응답들);
    } finally {
      this.page.off('request', 듣기);
    }
  }

  async 제출후새로고침(): Promise<void> {
    await this.제출();
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 제출후뒤로가기(): Promise<void> {
    await this.제출();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }
}
