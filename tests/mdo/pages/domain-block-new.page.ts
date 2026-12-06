import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 도메인차단추가화면 {
  static readonly 주소 = '/admin/domain_blocks/new';

  readonly 틀: 관리틀;
  readonly 도메인칸: Locator;
  readonly 심각도: Locator;
  readonly 미디어파일거부하기: Locator;
  readonly 신고거부: Locator;
  readonly 도메인이름난독화: Locator;
  readonly 비공개주석: Locator;
  readonly 공개주석: Locator;
  readonly 차단추가: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.심각도 = this.틀.본문.getByRole('combobox', { name: '심각도' });
    this.미디어파일거부하기 = this.틀.본문.getByRole('checkbox', { name: '미디어 파일 거부하기' });
    this.신고거부 = this.틀.본문.getByRole('checkbox', { name: '신고 거부' });
    this.도메인이름난독화 = this.틀.본문.getByRole('checkbox', { name: '도메인 이름 난독화' });
    this.비공개주석 = this.틀.본문.getByRole('textbox', { name: '비공개 주석', exact: true });
    this.공개주석 = this.틀.본문.getByRole('textbox', { name: '공개 주석', exact: true });
    this.차단추가 = this.틀.본문.getByRole('button', { name: '차단 추가', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(도메인차단추가화면.주소);
    await this.차단추가.waitFor();
  }

  async 선택지들(): Promise<string> {
    return (await this.심각도.getByRole('option').allInnerTexts()).map((글) => 글.trim()).join(', ');
  }

  async 선택된심각도(): Promise<string> {
    return this.심각도.evaluate((칸) => (칸 as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? '');
  }

  async 채우기(도메인: string, 심각도?: string): Promise<void> {
    await this.도메인칸.fill(도메인);
    if (심각도 !== undefined) await this.심각도.selectOption({ label: 심각도 });
  }

  async 차단추가누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.차단추가.click()]);
    await this.틀.제목.waitFor();
  }

  async 두번누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.차단추가.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 누른뒤새로고침(): Promise<void> {
    const 다뜸 = this.page.waitForEvent('load');
    await this.차단추가.click();
    await 다뜸;
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 누른뒤뒤로가기(): Promise<void> {
    await this.차단추가누르기();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  async 도메인오류있나(): Promise<boolean> {
    return this.도메인칸.evaluate((칸) => 칸.getAttribute('aria-invalid') === 'true' || 칸.closest('.field_with_errors') !== null);
  }

  오류문구(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  async 그려질때까지(): Promise<void> {
    await this.차단추가.waitFor();
  }
}
