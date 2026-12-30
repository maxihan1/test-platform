import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 이용약관화면 {
  static readonly 주소 = '/admin/terms_of_service';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 템플릿사용: Locator;
  readonly 자동게시안됨안내: Locator;
  readonly 상태글: Locator;
  readonly 게시일글: Locator;
  readonly 알리기: Locator;
  readonly 변경사항: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.템플릿사용 = this.틀.본문.getByRole('link', { name: '템플릿 사용', exact: true }).or(this.틀.본문.getByRole('button', { name: '템플릿 사용', exact: true }));
    this.자동게시안됨안내 = this.page.getByText('생성된 이용 약관은 자동으로 게시되지 않을 것입니다.');
    this.상태글 = this.틀.본문.getByText(/^\s*(활성|\d{4}-\d{2}-\d{2} 시행중)\s*$/);
    this.게시일글 = this.틀.본문.getByText(/^\s*\d{4}-\d{2}-\d{2}에 게시됨\s*$/);
    this.알리기 = this.틀.본문.getByRole('link', { name: '사용자들에게 알리기', exact: true });
    this.변경사항 = this.틀.본문.getByRole('heading', { name: '변경사항', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(이용약관화면.주소);
    await this.틀.제목.waitFor();
  }

  탭(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  async 템플릿사용누르기(): Promise<void> {
    await this.템플릿사용.click({ timeout: 10_000 });
  }
}
