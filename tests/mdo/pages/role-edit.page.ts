import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 역할수정화면 {
  static readonly 주소 = '/admin/roles/:번호/edit';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 우선순위칸: Locator;
  readonly 권한영역: Locator;
  readonly 저장버튼: Locator;
  readonly 삭제버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.우선순위칸 = this.틀.본문.getByRole('spinbutton', { name: '우선순위', exact: true });
    this.권한영역 = this.틀.본문.getByRole('heading', { name: '중재', exact: true, level: 2 });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
    this.삭제버튼 = this.틀.본문.getByRole('link', { name: '삭제', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(역할수정화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  권한(이름: string): Locator {
    return this.틀.본문.getByRole('checkbox', { name: new RegExp(`^${이름} `) });
  }

  async 권한묶음이름들(): Promise<string[]> {
    return this.틀.본문.getByRole('heading', { level: 2 }).allInnerTexts().then((이름들) => 이름들.map((이름) => 이름.trim()));
  }

  글자(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 삭제(): Promise<void> {
    this.page.once('dialog', (창) => {
      void 창.accept();
    });
    await Promise.all([this.page.waitForURL((u) => u.pathname === '/admin/roles'), this.삭제버튼.click()]);
    await this.틀.제목.waitFor();
  }
}
