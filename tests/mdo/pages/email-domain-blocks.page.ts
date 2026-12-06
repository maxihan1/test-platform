import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 차단된이메일도메인화면 {
  static readonly 주소 = '/admin/email_domain_blocks';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 표: 일괄표;
  readonly 새로추가하기: Locator;
  readonly 도메인칸: Locator;
  readonly 검색버튼: Locator;
  readonly 초기화: Locator;
  readonly 삭제하기: Locator;
  readonly 없음문구: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.표 = new 일괄표(page);
    this.새로추가하기 = this.틀.본문.getByRole('link', { name: '새로 추가하기', exact: true });
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.초기화 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
    this.삭제하기 = this.표.버튼('삭제하기');
    this.없음문구 = this.틀.본문.getByText('아무 것도 없습니다!', { exact: true });
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(차단된이메일도메인화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 검색(도메인: string): Promise<void> {
    await this.도메인칸.fill(도메인);
    await Promise.all([this.page.waitForURL((u) => u.searchParams.get('by_domain') === 도메인), this.검색버튼.click()]);
    await this.틀.제목.waitFor();
  }

  도메인링크(도메인: string): Locator {
    return this.틀.본문.getByRole('link', { name: 도메인, exact: true });
  }

  승인허용표시(도메인: string): Locator {
    return this.표.줄(도메인).getByText('승인을 통한 가입 허용');
  }

  가입시도문구(도메인: string): Locator {
    return this.표.줄(도메인).getByText(/지난 주 동안/);
  }

  async 도메인선택(도메인: string): Promise<void> {
    await Promise.all([this.page.waitForURL((u) => u.pathname === '/admin/accounts'), this.도메인링크(도메인).click()]);
    await this.틀.제목.waitFor();
  }

  async 새로추가하기누르기(): Promise<void> {
    await Promise.all([this.page.waitForURL(/\/admin\/email_domain_blocks\/new/), this.새로추가하기.click()]);
  }
}
