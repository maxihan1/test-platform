import type { Locator, Page } from '@playwright/test';

import { 내비게이션, 창 } from '../components/nav.component.js';

export class 정보화면 {
  static readonly 주소 = '/about';

  readonly 본문: Locator;
  readonly 관리자줄: Locator;
  readonly 구역: Locator;
  readonly 서버이름: Locator;
  readonly 관리자계정: Locator;
  readonly 썸네일ALT: Locator;
  readonly 그림설명창: 창;
  readonly 정보펼침: Locator;
  readonly 서버규칙펼침: Locator;
  readonly 제한된서버펼침: Locator;
  readonly 사용불가안내: Locator;
  readonly 사유없음: Locator;
  readonly 이용약관: Locator;
  readonly 메뉴: 내비게이션;
  readonly 왼쪽열: Locator;
  readonly 서버배너정보링크: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.관리자줄 = this.본문.getByText('관리자:').first();
    this.구역 = this.본문.getByRole('region', { name: '정보' });
    this.서버이름 = this.구역.getByRole('heading', { level: 1 });
    this.관리자계정 = this.구역.getByRole('link', { name: /@qa_admin/ });
    this.썸네일ALT = this.구역.getByRole('button', { name: 'ALT', exact: true });
    this.그림설명창 = new 창(page);
    this.정보펼침 = this.구역.getByRole('button', { name: '정보', exact: true });
    this.서버규칙펼침 = this.구역.getByRole('button', { name: '서버 규칙', exact: true });
    this.제한된서버펼침 = this.구역.getByRole('button', { name: '제한된 서버들', exact: true });
    this.사용불가안내 = this.구역.getByText('이 정보는 이 서버에서 사용할 수 없습니다.');
    this.사유없음 = this.구역.getByText('사유를 밝히지 않음').first();
    this.이용약관 = page.getByRole('link', { name: '이용 약관' });
    this.메뉴 = new 내비게이션(page);
    this.왼쪽열 = page.getByRole('contentinfo');
    this.서버배너정보링크 = page.getByRole('link', { name: '이 서버에 대한 더 많은 정보' });
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  왼쪽링크(이름: string): Locator {
    return this.왼쪽열.getByRole('link', { name: 이름, exact: true });
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(정보화면.주소);
    await this.관리자줄.waitFor();
  }

  async 정보펼침선택(): Promise<void> {
    await this.정보펼침.click();
  }

  async 제한된서버만펼치기(): Promise<void> {
    await this.정보펼침.click();
    await this.사용불가안내.waitFor({ state: 'detached' });
    await this.제한된서버펼치기();
  }

  async 썸네일ALT선택(): Promise<void> {
    await this.썸네일ALT.click();
  }

  async 서버배너정보선택(): Promise<void> {
    await this.서버배너정보링크.click();
    await this.관리자줄.waitFor();
  }

  async 왼쪽링크선택(이름: string): Promise<void> {
    await this.왼쪽링크(이름).click();
  }

  async 제한된서버펼치기(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/instance/domain_blocks');
    await this.제한된서버펼침.click();
    await 응답;
  }
}
