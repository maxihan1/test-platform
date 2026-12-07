import type { Locator, Page } from '@playwright/test';

import { 내비게이션, 펼침메뉴 } from '../components/nav.component.js';

export class 개인멘션화면 {
  static readonly 주소 = '/conversations';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 대화들: Locator;
  readonly 메뉴목록: 펼침메뉴;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '개인 멘션', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '개인 멘션' });
    this.대화들 = this.구역.getByRole('article');
    this.메뉴목록 = new 펼침메뉴(page);
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  대화(글: string): Locator {
    return this.대화들.filter({ hasText: 글 }).first();
  }

  대화버튼(글: string, 이름: string | RegExp): Locator {
    return this.대화(글).getByRole('button', { name: 이름 }).first();
  }

  대화문구(글: string, 찾을글: string): Locator {
    return this.대화(글).getByText(찾을글).first();
  }

  메뉴항목(이름: string): Locator {
    return this.메뉴목록.상자.getByRole('button', { name: 이름, exact: true }).first();
  }

  async 열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/conversations');
    await this.page.goto(개인멘션화면.주소);
    await 응답;
    await this.제목.waitFor();
  }

  async 대화기다리기(글: string): Promise<void> {
    await this.대화(글).waitFor({ timeout: 15_000 });
  }

  async 대화메뉴열기(글: string): Promise<void> {
    await this.대화버튼(글, '자세히').click();
    await this.메뉴목록.상자.waitFor();
  }
}
