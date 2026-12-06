import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 해시태그목록화면 {
  static readonly 주소 = '/admin/tags';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 게시물선택: Locator;
  readonly 정렬선택: Locator;
  readonly 이름칸: Locator;
  readonly 검색버튼: Locator;
  readonly 초기화링크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.게시물선택 = this.틀.본문.getByRole('combobox').filter({ has: page.getByRole('option', { name: '검토함', exact: true }) });
    this.정렬선택 = this.틀.본문.getByRole('combobox').filter({ has: page.getByRole('option', { name: '오래된 순', exact: true }) });
    this.이름칸 = this.틀.본문.getByRole('textbox', { name: '이름', exact: true });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.초기화링크 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
  }

  async 열기(이름?: string): Promise<void> {
    await this.page.goto(이름 === undefined ? 해시태그목록화면.주소 : `${해시태그목록화면.주소}?name=${encodeURIComponent(이름)}`);
    await this.틀.제목.waitFor();
  }

  태그링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: `#${이름}`, exact: true });
  }

  async 선택지글(선택: Locator): Promise<string[]> {
    return (await 선택.getByRole('option').allInnerTexts()).map((글) => 글.trim());
  }

  async 태그열기(이름: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.태그링크(이름).click()]);
  }

  async 태그번호(이름: string): Promise<string> {
    await this.열기(이름);
    if ((await this.태그링크(이름).count()) === 0) throw new Error(`해시태그 #${이름} 이 목록에 없다`);
    const 주소 = (await this.태그링크(이름).getAttribute('href')) ?? '';
    const 번호 = /\/admin\/tags\/(\d+)/.exec(주소)?.[1];
    if (번호 === undefined) throw new Error(`해시태그 #${이름} 의 번호를 못 찾았다`);
    return 번호;
  }
}
