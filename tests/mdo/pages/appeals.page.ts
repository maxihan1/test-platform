import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 이의제기화면 {
  static readonly 주소 = '/admin/disputes/appeals';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 대기중: Locator;
  readonly 승인됨: Locator;
  readonly 거부됨: Locator;
  readonly 없음문구: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.대기중 = this.틀.본문.getByRole('link', { name: /^대기 중 \(\d+\)$/ });
    this.승인됨 = this.틀.본문.getByRole('link', { name: '승인됨', exact: true });
    this.거부됨 = this.틀.본문.getByRole('link', { name: '거부됨', exact: true });
    this.없음문구 = this.틀.본문.getByText('이의제기 없음.', { exact: true });
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(이의제기화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 선택됐나(필터: Locator): Promise<boolean> {
    return 필터.evaluate((e) => e.classList.contains('selected') || e.getAttribute('aria-current') !== null);
  }

  async 거부됨선택(): Promise<void> {
    await Promise.all([this.page.waitForURL((u) => u.searchParams.get('status') === 'rejected'), this.거부됨.click()]);
    await this.틀.제목.waitFor();
  }

  이의줄(아이디: string): Locator {
    return this.틀.본문.getByRole('link').filter({ hasText: `${아이디}에게` });
  }

  이의줄글(아이디: string, 글: string): Locator {
    return this.이의줄(아이디).getByText(글).first();
  }

  async 이의줄처벌종류(아이디: string): Promise<string> {
    const 제목 = ((await this.이의줄(아이디).first().getByText('님이').first().textContent()) ?? '').replace(/\s+/g, ' ').trim();
    const 자리 = 제목.indexOf(아이디);
    if (자리 < 0) return '';
    const 뒤 = 제목.slice(자리 + 아이디.length);
    return 뒤.replace(/^(에게|의)\s*/, '').replace(/\s*(을|를)?\s*보냈습니다$/, '').trim();
  }

  이의줄시각(아이디: string): Locator {
    return this.이의줄(아이디).getByRole('time').first();
  }

  async 이의줄선택(아이디: string): Promise<void> {
    await Promise.all([this.page.waitForURL(/\/admin\/disputes\/strikes\/\d+/), this.이의줄(아이디).first().click()]);
    await this.틀.제목.waitFor();
  }
}
