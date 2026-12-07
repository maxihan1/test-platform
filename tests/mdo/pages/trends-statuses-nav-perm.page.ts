import type { Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 유행게시물화면 {
  static readonly 주소 = '/admin/trends/statuses';

  readonly 틀: 관리틀;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
  }

  async 열기(): Promise<void> {
    await this.page.goto(유행게시물화면.주소);
    await this.틀.제목.waitFor();
  }

  async 묶음메뉴보임(묶음이름: string, 이름: string): Promise<boolean> {
    await this.틀.사이드바.펼치기();
    return this.틀.사이드바.묶음메뉴(묶음이름, 이름).isVisible();
  }

  async 사이드바메뉴이름들(): Promise<string[]> {
    await this.틀.사이드바.펼치기();
    return this.틀.사이드바.메뉴판.getByRole('link').allInnerTexts().then((이름들) => 이름들.map((이름) => 이름.trim()));
  }
}
