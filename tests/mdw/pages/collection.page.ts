import type { Locator, Page } from '@playwright/test';

import { 창, 펼침메뉴 } from '../components/nav.component.js';

export class 컬렉션화면 {
  static readonly 주소 = '/collections/117596702442894739';

  readonly 뜬창: 창;
  readonly 메뉴목록: 펼침메뉴;
  readonly 본문: Locator;
  readonly 구역: Locator;
  readonly 이름: Locator;
  readonly 공유: Locator;
  readonly 자세히: Locator;
  readonly 정렬: Locator;
  readonly 계정들: Locator;

  constructor(private readonly page: Page) {
    this.뜬창 = new 창(page);
    this.메뉴목록 = new 펼침메뉴(page);
    this.본문 = page.getByRole('main');
    this.구역 = this.본문.getByRole('region').first();
    this.이름 = this.구역.getByRole('heading', { level: 2 }).first();
    this.공유 = this.구역.getByRole('button', { name: '이 컬렉션 공유' });
    this.자세히 = this.구역.getByRole('button', { name: '자세히' }).first();
    this.정렬 = this.구역.getByRole('combobox', { name: /정렬/ });
    this.계정들 = this.구역.getByRole('article');
  }

  정렬선택지(이름: string): Locator {
    return this.정렬.getByRole('option', { name: 이름, exact: true });
  }

  선택지있나(이름: string): Promise<boolean> {
    return this.정렬선택지(이름).count().then((수) => 수 > 0);
  }

  계정(사용자명: string): Locator {
    return this.계정들.filter({ hasText: `@${사용자명}@` }).first();
  }

  버튼(이름: string): Locator {
    return this.구역.getByRole('button', { name: 이름 }).first();
  }

  메뉴항목(이름: string | RegExp): Locator {
    return this.메뉴목록.항목(이름);
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 열기(주소: string): Promise<void> {
    await this.page.goto(new URL(주소, 'https://x').pathname);
    await this.이름.waitFor();
    await this.계정들.first().waitFor();
  }

  async 메뉴열기(): Promise<void> {
    await this.자세히.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 지우기창열기(): Promise<void> {
    await this.메뉴열기();
    await this.메뉴목록.항목('컬렉션 지우기').click();
    await this.뜬창.상자.waitFor();
  }

  async 정렬열기(): Promise<void> {
    await this.정렬.click();
  }
}
