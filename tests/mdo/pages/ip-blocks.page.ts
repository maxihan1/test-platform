import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class IP규칙화면 {
  static readonly 주소 = '/admin/ip_blocks';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 표: 일괄표;
  readonly 규칙만들기: Locator;
  readonly 검색칸: Locator;
  readonly 검색버튼: Locator;
  readonly 초기화: Locator;
  readonly 삭제: Locator;
  readonly 없음문구: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.표 = new 일괄표(page);
    this.규칙만들기 = this.틀.본문.getByRole('link', { name: '규칙 만들기', exact: true });
    this.검색칸 = this.틀.본문.getByPlaceholder('192.0.2.0/24', { exact: true });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.초기화 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
    this.삭제 = this.표.버튼('삭제');
    this.없음문구 = this.틀.본문.getByText('아무 것도 없습니다!', { exact: true });
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(IP규칙화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 검색(주소: string): Promise<void> {
    await this.검색칸.fill(주소);
    await Promise.all([this.page.waitForURL((u) => u.searchParams.get('ip') === 주소), this.검색버튼.click()]);
    await this.틀.제목.waitFor();
  }

  규칙줄(주소: string): Locator {
    return this.표.줄들.filter({ has: this.page.getByRole('link', { name: new RegExp(`^${주소.replace(/\./g, '\\.')}(/\\d+)?$`) }) });
  }
}
