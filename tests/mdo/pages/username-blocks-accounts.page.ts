import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 사용자명규칙화면계정 {
  static readonly 주소 = '/admin/username_blocks';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;
  readonly 단어칸: Locator;
  readonly 비교방식: Locator;
  readonly 승인허용: Locator;
  readonly 규칙만들기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
    this.단어칸 = this.틀.본문.getByRole('textbox', { name: '일치할 단어', exact: true });
    this.비교방식 = this.틀.본문.getByRole('combobox', { name: '비교 방식', exact: true });
    this.승인허용 = this.틀.본문.getByRole('checkbox', { name: '승인을 통한 가입 허용', exact: true });
    this.규칙만들기 = this.틀.본문.getByRole('button', { name: '규칙 만들기', exact: true });
  }

  async 승인규칙만들기(단어: string): Promise<void> {
    await this.page.goto(`${사용자명규칙화면계정.주소}/new`);
    await this.틀.제목.waitFor();
    await this.단어칸.fill(단어);
    await this.비교방식.selectOption({ label: '포함' });
    await this.승인허용.check();
    await Promise.all([this.page.waitForEvent('load'), this.규칙만들기.click()]);
    await this.틀.제목.waitFor();
  }

  async 지우기(단어: string): Promise<void> {
    await this.page.goto(사용자명규칙화면계정.주소);
    await this.틀.제목.waitFor();
    if ((await this.표.줄(단어).count()) === 0) return;
    await this.표.줄체크(단어).check();
    this.page.once('dialog', (창) => void 창.accept());
    await this.표.버튼누르기('삭제');
  }
}
