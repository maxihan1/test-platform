import type { Locator, Page } from '@playwright/test';

import { 내비게이션 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 유행중화면 {
  static readonly 주소 = '/explore';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 글들: 글목록;
  readonly 링크글들: 글목록;
  readonly 빈안내: Locator;
  readonly 추천카드들: Locator;
  readonly 소식공유수들: Locator;
  readonly 오류알림: Locator;
  readonly 알림띠: Locator;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '유행 중', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '유행 중' });
    this.글들 = new 글목록(page, this.구역);
    this.링크글들 = new 글목록(page, this.본문);
    this.빈안내 = this.구역.getByText('아직 유행하는 것이 없습니다. 나중에 다시 확인하세요!');
    this.추천카드들 = this.구역.getByRole('article');
    this.소식공유수들 = this.구역.getByRole('link', { name: /\d.*게시물$/ });
    this.오류알림 = page.getByRole('alert').first();
    this.알림띠 = page.getByRole('status').filter({ hasText: /\S/ }).first();
  }

  탭(이름: string): Locator {
    return this.구역.getByRole('link', { name: 이름, exact: true });
  }

  추천카드버튼(이름: string): Locator {
    return this.추천카드들.getByRole('button', { name: 이름, exact: true });
  }

  추천카드(사용자명: string): Locator {
    return this.추천카드들.filter({ hasText: `@${사용자명}` });
  }

  문구(글: string): Locator {
    return this.구역.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname.startsWith('/api/v1/trends/statuses'));
    await this.page.goto(유행중화면.주소);
    await 응답;
    await this.제목.waitFor();
  }

  async 탭선택(이름: string, 경로: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => /^\/api\/v[12]\/(trends|suggestions)/.test(new URL(r.url()).pathname));
    await this.탭(이름).click();
    await 응답;
    await this.page.waitForURL((u) => u.pathname === 경로);
  }

  async 비어도열기(): Promise<void> {
    await this.page.goto(유행중화면.주소);
    await this.제목.waitFor();
    await this.글들.모두.first().or(this.빈안내).waitFor();
  }

  async 첫소식열기(): Promise<void> {
    await this.소식공유수들.first().click();
    await this.page.waitForURL((u) => u.pathname.startsWith('/links/'));
  }

  async 탭만선택(이름: string): Promise<void> {
    await this.탭(이름).click();
  }

  async 목록그려질때까지(): Promise<void> {
    await this.추천카드들.first().or(this.빈안내).waitFor();
  }
}
