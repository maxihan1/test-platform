import type { Locator, Page } from '@playwright/test';

import { 창 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 리스트화면 {
  static readonly 주소 = '/lists/1';

  readonly 뜬창: 창;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 설정버튼: Locator;
  readonly 편집: Locator;
  readonly 삭제: Locator;
  readonly 글들: 글목록;
  readonly 빈안내: Locator;
  readonly 없음안내: Locator;
  readonly 로그인안내: Locator;

  constructor(private readonly page: Page) {
    this.뜬창 = new 창(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 }).first();
    this.설정버튼 = this.본문.getByRole('button', { name: /^설정 (보이기|숨기기)$/ });
    this.편집 = this.본문.getByRole('link', { name: '리스트 편집' });
    this.삭제 = this.본문.getByRole('button', { name: '리스트 삭제' });
    this.글들 = new 글목록(page, this.본문);
    this.빈안내 = this.본문.getByText('리스트에 아직 아무것도 없습니다. 리스트의 누군가가 게시물을 올리면 여기에 나타납니다.').first();
    this.없음안내 = page.getByText('요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?').first();
    this.로그인안내 = page.getByRole('link', { name: '로그인' }).or(page.getByRole('button', { name: '로그인' })).first();
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(`/lists/${번호}`);
    await this.제목.waitFor();
    await this.글들.모두.first().or(this.빈안내).waitFor();
  }

  async 열어보기(번호: string): Promise<void> {
    await this.page.goto(`/lists/${번호}`);
    await this.제목.or(this.없음안내).or(this.로그인안내).first().waitFor();
  }

  async 설정열기(): Promise<void> {
    await this.설정버튼.click();
    await this.삭제.waitFor();
  }

  async 삭제창열기(): Promise<void> {
    await this.설정열기();
    await this.삭제.click();
    await this.뜬창.상자.waitFor();
  }

  async 편집열기(): Promise<void> {
    await this.설정열기();
    await this.편집.click();
    await this.본문.getByRole('link', { name: /리스트 구성원 관리/ }).click();
    await this.page.getByRole('heading', { name: '리스트 구성원 관리', level: 1 }).waitFor();
  }

  async 편집누르기(): Promise<void> {
    await this.편집.click();
    await this.page.waitForURL(/\/lists\/\d+\/edit/);
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }
}
