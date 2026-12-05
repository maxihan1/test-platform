import type { Locator, Page } from '@playwright/test';

import { 내비게이션, 창, 펼침메뉴 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 해시태그화면 {
  static readonly 주소 = '/tags';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 팔로우: Locator;
  readonly 팔로우해제: Locator;
  readonly 설정버튼: Locator;
  readonly 추가해시태그포함: Locator;
  readonly 아직안씀: Locator;
  readonly 비공개안내: Locator;
  readonly 글들: 글목록;
  readonly 메뉴목록: 펼침메뉴;
  readonly 뜬창: 창;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.글들 = new 글목록(page, this.본문);
    this.메뉴목록 = new 펼침메뉴(page);
    this.뜬창 = new 창(page);
    this.팔로우 = this.본문.getByRole('button', { name: '해시태그 팔로우', exact: true });
    this.팔로우해제 = this.본문.getByRole('button', { name: '해시태그 팔로우 해제', exact: true });
    this.설정버튼 = this.본문.getByRole('button', { name: /^(설정 보이기|설정 숨기기|Menu)$/ }).first();
    this.추가해시태그포함 = page.getByText('이 열에 추가 해시태그 포함').first();
    this.아직안씀 = page.getByText('이 해시태그는 아직 사용되지 않았습니다.').first();
    this.비공개안내 = page.getByText('이 해시태그를 확인하고 팔로우하려면 가입 또는 로그인하세요.').first();
  }

  머리(태그: string): Locator {
    return this.본문.getByRole('region', { name: `#${태그}` });
  }

  통계(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  선택지(이름: string): Locator {
    return this.page.getByText(이름, { exact: true }).first();
  }

  주소경로(): string {
    return decodeURIComponent(new URL(this.page.url()).pathname);
  }

  async 열기(태그: string): Promise<void> {
    await this.page.goto(`${해시태그화면.주소}/${encodeURIComponent(태그)}`);
    await this.메뉴.그려질때까지();
  }

  async 글메뉴항목선택(글자: string, 항목: string): Promise<void> {
    const 글 = this.글들.글(글자);
    await 글.끌어오기();
    await 글.자세히.click();
    await this.메뉴목록.항목(항목).click();
  }

  async 팔로우선택(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/tags\/.+\/follow$/.test(new URL(r.url()).pathname));
    await this.팔로우.click();
    await 응답;
  }

  async 설정열기(): Promise<void> {
    await this.설정버튼.click();
  }

  async 머리그려질때까지(태그: string): Promise<void> {
    await this.머리(태그).waitFor();
  }
}
