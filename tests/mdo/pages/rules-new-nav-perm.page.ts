import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 서버규칙추가화면 {
  static readonly 주소 = '/admin/rules/new';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 규칙칸: Locator;
  readonly 추가버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.규칙칸 = this.틀.본문.getByRole('textbox', { name: '규칙', exact: true });
    this.추가버튼 = this.틀.본문.getByRole('button', { name: '규칙 추가', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버규칙추가화면.주소);
    await this.규칙칸.waitFor();
  }

  async 토큰바꿔추가(글: string): Promise<number> {
    await this.규칙칸.fill(글);
    await this.추가버튼.evaluate((버튼) => {
      const 칸 = (버튼 as HTMLButtonElement).form?.elements.namedItem('authenticity_token') as HTMLInputElement | null;
      if (칸 === null) throw new Error('보안 토큰 칸을 못 찾았다');
      칸.value = `${칸.value.slice(0, -4)}xxxx`;
    });
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/admin/rules');
    await this.추가버튼.click();
    const 상태 = (await 응답).status();
    await this.틀.제목.waitFor();
    return 상태;
  }
}
