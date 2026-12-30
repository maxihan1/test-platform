import type { Locator, Page } from '@playwright/test';

import { 내비게이션, 펼침메뉴 } from '../components/nav.component.js';
import { 글목록 } from '../components/status.component.js';

export class 실시간피드화면 {
  static readonly 주소 = '/public/local';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 글들: 글목록;
  readonly 배너지우기: Locator;
  readonly 설정버튼: Locator;
  readonly 설정항목들: Locator;
  readonly 미디어만: Locator;
  readonly 새항목버튼: Locator;
  readonly 빈안내: Locator;
  readonly 비활성안내: Locator;
  readonly 메뉴목록: 펼침메뉴;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.메뉴목록 = new 펼침메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '실시간 피드', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '실시간 피드' });
    this.글들 = new 글목록(page, this.구역);
    this.배너지우기 = this.구역.getByRole('button', { name: '지우기', exact: true });
    this.설정버튼 = this.본문.getByRole('button', { name: /^설정 (보이기|숨기기)$/ });
    this.설정항목들 = this.본문.getByRole('checkbox');
    this.미디어만 = this.본문.getByRole('checkbox', { name: '미디어만' });
    this.새항목버튼 = this.본문.getByRole('button', { name: /개의 새 항목/ }).first();
    this.빈안내 = this.본문.getByText('로컬 타임라인에 아무것도 없습니다. 아무거나 적어 보세요!').first();
    this.비활성안내 = this.본문.getByText('이 피드는 서버 관리자에 의해 비활성화되었습니다.').first();
  }

  탭(이름: string): Locator {
    return this.구역.getByRole('link', { name: 이름, exact: true });
  }

  배너문구(글: string): Locator {
    return this.구역.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(실시간피드화면.주소);
    await this.제목.waitFor();
    await this.글들.모두.first().or(this.빈안내).or(this.비활성안내).waitFor();
  }

  async 다른서버열기(): Promise<void> {
    const 관계 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/accounts/relationships', { timeout: 10_000 }).catch(() => undefined);
    await this.page.goto('/public/remote');
    await this.글들.첫글그려질때까지();
    await 관계;
  }

  async 글메뉴열기(글자: string): Promise<void> {
    const 글 = this.글들.글(글자);
    await 글.끌어오기();
    await 글.자세히.click();
    await this.메뉴목록.상자.waitFor();
  }

  async 탭선택(이름: string): Promise<void> {
    await this.탭(이름).click();
  }

  async 탭선택하고기다리기(이름: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/timelines/public');
    await this.탭(이름).click();
    await 응답;
  }

  async 배너지우기선택(): Promise<void> {
    await this.배너지우기.click();
  }

  새글(글자: string): Locator {
    return this.글들.모두.filter({ hasText: 글자 }).first();
  }

  async 첫글글자(): Promise<string> {
    return this.글들.모두.first().innerText();
  }

  새항목(글: string): Locator {
    return this.본문.getByRole('button', { name: 글 }).first();
  }

  async 새항목보기(): Promise<void> {
    await this.새항목버튼.click();
  }

  async 설정열기(): Promise<void> {
    await this.설정버튼.click();
    await this.설정항목들.first().waitFor();
  }
}
