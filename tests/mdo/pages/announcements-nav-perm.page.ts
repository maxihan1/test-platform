import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 공지사항화면 {
  static readonly 주소 = '/admin/announcements';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
  }

  async 열기(): Promise<void> {
    await this.page.goto(공지사항화면.주소);
    await this.틀.제목.waitFor();
  }

  공지(글: string): Locator {
    return this.틀.본문.getByRole('link', { name: 글 });
  }

  async 공지번호(글: string): Promise<string> {
    return /\/admin\/announcements\/(\d+)/.exec((await this.공지(글).getAttribute('href')) ?? '')?.[1] ?? '';
  }

  async 공지동작이름들(글: string): Promise<string[]> {
    return this.공지(글).evaluate((링크) =>
      Array.from(링크.parentElement?.getElementsByTagName('a') ?? [])
        .filter((a) => a !== 링크)
        .map((a) => (a.textContent ?? '').trim()),
    );
  }

  async 공지삭제(글: string): Promise<void> {
    this.page.once('dialog', (창) => {
      void 창.accept();
    });
    await Promise.all([
      this.page.waitForEvent('load'),
      this.공지(글).evaluate((링크) => {
        const 삭제 = Array.from(링크.parentElement?.getElementsByTagName('a') ?? []).find((a) => (a.textContent ?? '').trim() === '삭제');
        if (삭제 === undefined) throw new Error('공지 삭제 링크를 못 찾았다');
        삭제.click();
      }),
    ]);
    await this.틀.제목.waitFor();
  }
}
