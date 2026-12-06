import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 서버규칙화면 {
  static readonly 주소 = '/admin/rules';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 규칙들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.규칙들 = this.틀.본문.getByRole('link', { name: /^\d+\. / });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버규칙화면.주소);
    await this.틀.제목.waitFor();
  }

  규칙(글: string): Locator {
    return this.규칙들.filter({ hasText: 글 });
  }

  async 사이드바메뉴보임(묶음이름: string, 이름: string): Promise<boolean> {
    await this.틀.사이드바.펼치기();
    return this.틀.사이드바.묶음메뉴(묶음이름, 이름).isVisible();
  }

  async 규칙지우기(글: string): Promise<void> {
    this.page.once('dialog', (창) => {
      void 창.accept();
    });
    await Promise.all([
      this.page.waitForEvent('load'),
      this.틀.본문.getByRole('link', { name: new RegExp(`^\\d+\\. ${글}`) }).evaluate((링크) => {
        let 항목: HTMLElement | null = 링크 as HTMLElement;
        for (let 단 = 0; 단 < 4 && 항목 !== null; 단 += 1) {
          const 삭제 = Array.from(항목.getElementsByTagName('a')).find((a) => (a.textContent ?? '').trim() === '삭제');
          if (삭제 !== undefined) {
            삭제.click();
            return;
          }
          항목 = 항목.parentElement;
        }
        throw new Error('규칙 삭제 링크를 못 찾았다');
      }),
    ]);
    await this.틀.제목.waitFor();
  }
}
