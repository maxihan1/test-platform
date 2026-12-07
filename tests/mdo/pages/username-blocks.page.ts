import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 사용자명규칙화면 {
  static readonly 주소 = '/admin/username_blocks';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 표: 일괄표;
  readonly 새로추가: Locator;
  readonly 삭제: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.표 = new 일괄표(page);
    this.새로추가 = this.틀.본문.getByRole('link', { name: '새로 추가', exact: true });
    this.삭제 = this.표.버튼('삭제');
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(사용자명규칙화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  규칙줄(단어: string): Locator {
    return this.표.줄들.filter({ has: this.page.getByRole('link', { name: 단어, exact: true }) });
  }

  규칙줄글(단어: string, 글: string): Locator {
    return this.규칙줄(단어).getByText(글).first();
  }

  async 지우기(단어: string): Promise<void> {
    await this.열기();
    const 체크 = this.틀.본문.getByRole('checkbox', { name: 단어, exact: true });
    const 개수 = await 체크.count();
    if (개수 === 0) return;
    for (let 자리 = 0; 자리 < 개수; 자리 += 1) await 체크.nth(자리).check();
    this.page.once('dialog', (창) => void 창.accept());
    await this.표.버튼누르기('삭제');
    await this.틀.제목.waitFor();
  }

  async 편집열기(단어: string): Promise<void> {
    await Promise.all([this.page.waitForURL(/\/edit$/), this.규칙줄(단어).getByRole('link', { name: 단어, exact: true }).click()]);
    await this.틀.제목.waitFor();
  }

  async 줄삭제누르기(단어: string): Promise<void> {
    await this.틀.본문.getByRole('checkbox', { name: 단어, exact: true }).check();
    await this.삭제.click();
  }
}
