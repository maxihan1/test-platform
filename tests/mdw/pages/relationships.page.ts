import type { Dialog, Locator, Page } from '@playwright/test';

import { 일괄표 } from '../components/settings.component.js';

export class 관계관리화면 {
  static readonly 주소 = '/relationships';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 팔로우해제: Locator;
  readonly 줄들: Locator;
  readonly 표: 일괄표;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '팔로잉과 팔로워', level: 1 });
    this.팔로우해제 = this.본문.getByRole('button', { name: '선택한 사용자들을 팔로우 해제' });
    this.줄들 = this.본문.getByRole('row');
    this.표 = new 일괄표(page);
  }

  줄선택칸(사용자명: string): Locator {
    return this.표.줄(new RegExp(`@${사용자명}(@|\\b)`)).getByRole('checkbox').first();
  }

  필터제목(이름: string): Locator {
    return this.본문.getByText(이름, { exact: true }).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(관계관리화면.주소);
    await this.제목.waitFor();
  }

  async 일괄해제누르기(사용자명: string): Promise<string> {
    let 글 = '';
    const 받기 = (창: Dialog): void => {
      글 = 창.message();
      void 창.dismiss();
    };
    this.page.once('dialog', 받기);
    await this.줄선택칸(사용자명).check();
    await this.팔로우해제.click();
    this.page.off('dialog', 받기);
    return 글;
  }
}
