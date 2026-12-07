import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 도메인차단확인화면 {
  static readonly 주소 = '/admin/domain_blocks';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 취소: Locator;
  readonly 정지: Locator;
  readonly 영향요약제목: Locator;
  readonly 영향요약표: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.취소 = this.틀.본문.getByRole('link', { name: '취소', exact: true });
    this.정지 = this.틀.본문.getByRole('button', { name: '정지', exact: true });
    this.영향요약제목 = this.틀.본문.getByRole('heading', { name: '영향 요약', exact: true });
    this.영향요약표 = this.틀.본문.getByRole('table');
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(도메인차단확인화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 영향요약표보임(): Promise<boolean> {
    return (await this.영향요약제목.isVisible()) && (await this.영향요약표.isVisible());
  }
}
