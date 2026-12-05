import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 필터목록화면 {
  static readonly 주소 = '/filters';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 추가: Locator;
  readonly 삭제들: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '필터', level: 1 });
    this.추가 = this.본문.getByRole('link', { name: '필터 추가' });
    this.삭제들 = this.본문.getByRole('link', { name: '삭제' });
  }

  필터(제목: string): Locator {
    return this.본문.getByRole('link', { name: 제목, exact: true });
  }

  문구(글: string | RegExp): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(필터목록화면.주소);
    await this.추가.waitFor();
  }

  async 그려질때까지(): Promise<void> {
    await this.추가.waitFor();
  }

  async 같은제목개수(제목: string): Promise<number> {
    return this.필터(제목).count();
  }

  async 필터주소(제목: string): Promise<string> {
    const 주소 = await this.필터(제목).first().getAttribute('href');
    if (!주소) throw new Error(`필터 ${제목} 의 편집 주소를 못 읽었다`);
    return 주소;
  }

  async 하나뿐인필터삭제(): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.삭제들.first().click();
    });
    await this.추가.waitFor();
  }

  async 필터게시물열기(): Promise<void> {
    await this.본문.getByRole('link', { name: /개의 게시물/ }).first().click();
    await this.page.getByRole('main').getByRole('heading', { level: 1 }).waitFor();
  }

  async 필터삭제(제목: string): Promise<void> {
    const 주소 = await this.필터주소(제목);
    const 번호 = /\/filters\/(\d+)/.exec(주소)?.[1];
    if (!번호) throw new Error(`필터 ${제목} 의 번호를 못 읽었다`);
    const 자리 = await this.삭제들.evaluateAll((링크들, 찾을) => 링크들.findIndex((링크) => 링크.getAttribute('href') === `/filters/${찾을}`), 번호);
    if (자리 < 0) throw new Error(`필터 ${제목} 의 [삭제] 링크를 못 찾았다`);
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.삭제들.nth(자리).click();
    });
    await this.추가.waitFor();
  }
}
