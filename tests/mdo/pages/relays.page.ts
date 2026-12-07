import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 릴레이화면 {
  static readonly 주소 = '/admin/relays';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 설명: Locator;
  readonly 릴레이연결설정: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.설명 = this.틀.본문.getByRole('paragraph').filter({ hasText: /^\s*연합 릴레이\s*는 서버들 사이에서/ });
    this.릴레이연결설정 = this.틀.본문.getByRole('link', { name: '릴레이 연결 설정', exact: true });
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(릴레이화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 설명글(): Promise<string> {
    return (await this.설명.innerText()).replace(/\s+/g, ' ').trim();
  }

  async 연결설정선택(): Promise<void> {
    await Promise.all([this.page.waitForURL(/\/admin\/relays\/new/), this.릴레이연결설정.click()]);
    await this.틀.제목.waitFor();
  }
}
