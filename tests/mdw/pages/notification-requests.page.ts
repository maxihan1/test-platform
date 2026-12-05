import type { Locator, Page } from '@playwright/test';

import { 창, 펼침메뉴 } from '../components/nav.component.js';

export class 걸러진알림화면 {
  static readonly 주소 = '/notifications/requests';

  readonly 확인창: 창;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 요청들: Locator;
  readonly 설정버튼: Locator;
  readonly 배너최소화: Locator;
  readonly 편집: Locator;
  readonly 수락: Locator;
  readonly 메뉴목록: 펼침메뉴;
  readonly 선택메뉴: Locator;
  readonly 빈안내: Locator;

  constructor(private readonly page: Page) {
    this.확인창 = new 창(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '걸러진 알림', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '걸러진 알림' });
    this.요청들 = this.구역.getByRole('article');
    this.설정버튼 = this.본문.getByRole('button', { name: /^설정 (보이기|숨기기)$/ });
    this.배너최소화 = this.본문.getByRole('checkbox', { name: '걸러진 알림 배너 최소화' });
    this.편집 = this.본문.getByRole('button', { name: '편집', exact: true });
    this.수락 = page.getByRole('menuitem', { name: /수락/ }).or(page.getByRole('button', { name: /^수락/ })).first();
    this.메뉴목록 = new 펼침메뉴(page);
    this.선택메뉴 = this.본문.getByRole('button', { name: /selected$/ });
    this.빈안내 = this.본문.getByText(/걸러진 알림이 없습니다|아직 아무것도 없습니다/).first();
  }

  요청(사용자명: string): Locator {
    return this.요청들.filter({ hasText: `@${사용자명}` }).first();
  }

  요청버튼(사용자명: string, 이름: string): Locator {
    return this.요청(사용자명).getByRole('button', { name: 이름, exact: true });
  }

  요청선택칸(사용자명: string): Locator {
    return this.요청(사용자명).getByRole('checkbox');
  }

  async 열기(): Promise<void> {
    await this.page.goto(걸러진알림화면.주소);
    await this.제목.waitFor();
  }

  async 요청그려질때까지(사용자명: string): Promise<void> {
    await this.요청(사용자명).waitFor();
  }

  async 요청메뉴선택(사용자명: string, 항목: string): Promise<void> {
    await this.요청버튼(사용자명, '자세히').click();
    await this.메뉴목록.항목(항목).click();
  }

  async 요청지우기(사용자명: string): Promise<void> {
    await this.요청버튼(사용자명, '지우기').click();
  }

  async 편집선택(): Promise<void> {
    await this.편집.click();
  }

  async 요청선택(사용자명: string): Promise<void> {
    await this.요청선택칸(사용자명).check();
  }

  async 선택한요청메뉴선택(항목: string | RegExp): Promise<void> {
    await this.선택메뉴.click();
    await this.메뉴목록.항목(항목).click();
  }

  async 배너최소화켜기(): Promise<void> {
    await this.배너최소화.check();
  }

  async 배너최소화끄기(): Promise<void> {
    await this.배너최소화.uncheck();
  }

  async 설정열기(): Promise<void> {
    await this.설정버튼.click();
    await this.배너최소화.waitFor();
  }
}
