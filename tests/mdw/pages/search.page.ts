import type { Locator, Page } from '@playwright/test';

import { 내비게이션 } from '../components/nav.component.js';

export class 검색화면 {
  static readonly 주소 = '/search';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 검색칸: Locator;
  readonly 비로그인검색칸: Locator;
  readonly 검색옵션: Locator;
  readonly 최근검색없음: Locator;
  readonly 검색옵션안내: Locator;
  readonly 검색초기화: Locator;
  readonly 모두보기: Locator;
  readonly 결과없음: Locator;
  readonly 빈검색안내: Locator;
  readonly 로그인만안내: Locator;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.검색칸 = page.getByRole('search').getByRole('textbox').first();
    this.비로그인검색칸 = page.getByRole('search').getByRole('textbox', { name: '검색', exact: true });
    this.검색옵션 = page.getByRole('dialog', { name: '검색 옵션' });
    this.최근검색없음 = this.검색옵션.getByText('최근 검색 기록이 없습니다');
    this.검색옵션안내 = this.검색옵션.getByText('mastodon.maxihan.com에서는 이용할 수 없습니다.');
    this.검색초기화 = page.getByRole('search').getByRole('button', { name: '검색 초기화' }).first();
    this.모두보기 = this.본문.getByRole('button', { name: '모두 보기' }).first();
    this.결과없음 = this.본문.getByText('결과가 없습니다.').first();
    this.빈검색안내 = this.본문.getByText('게시물, 프로필, 해시태그를 검색해보세요.').first();
    this.로그인만안내 = this.본문.getByText('로그인되어 있을 때만 할 수 있습니다.').first();
  }

  빠른작업(이름: string): Locator {
    return this.검색옵션.getByRole('button', { name: 이름 });
  }

  탭(이름: string): Locator {
    return this.본문.getByRole('button', { name: 이름, exact: true });
  }

  구획(이름: string): Locator {
    return this.본문.getByRole('heading', { name: 이름, exact: true, level: 3 });
  }

  최근검색(글: string): Locator {
    return this.검색옵션.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(검색화면.주소);
    await this.빈검색안내.waitFor();
  }

  async 검색칸선택(): Promise<void> {
    await this.검색칸.click();
    await this.검색옵션.waitFor();
  }

  async 검색어입력(글: string): Promise<void> {
    await this.검색칸.fill(글);
    await this.검색옵션.getByRole('heading', { name: '빠른 작업' }).waitFor();
  }

  async 검색하기(글: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v2/search');
    await this.검색칸.fill(글);
    await this.검색칸.press('Enter');
    await 응답;
    await this.탭('전부').waitFor();
  }

  async 비로그인검색하기(글: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v2/search');
    await this.비로그인검색칸.fill(글);
    await this.비로그인검색칸.press('Enter');
    await 응답;
    await this.탭('전부').waitFor();
  }

  async 엔터만입력(글: string): Promise<void> {
    await this.검색칸.fill(글);
    await this.검색칸.press('Enter');
  }

  async 빠른작업선택(이름: string): Promise<void> {
    await this.빠른작업(이름).click();
  }

  async 검색초기화선택(): Promise<void> {
    await this.검색초기화.click();
  }

  async 검색칸초점있나(): Promise<boolean> {
    return this.검색칸.evaluate((칸) => 칸 === document.activeElement);
  }

  async 비로그인검색칸안내글(): Promise<string | null> {
    return this.비로그인검색칸.getAttribute('placeholder');
  }

  async 탭선택(이름: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v2/search');
    await this.탭(이름).click();
    await 응답;
  }
}
