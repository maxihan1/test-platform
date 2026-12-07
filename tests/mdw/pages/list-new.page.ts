import type { Locator, Page } from '@playwright/test';

import { 끊긴이동만넘기기 } from '../helpers/wait.helper.js';

export class 리스트만들기화면 {
  static readonly 주소 = '/lists/new';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 이름칸: Locator;
  readonly 답글범위: Locator;
  readonly 홈에서숨기기: Locator;
  readonly 만들기: Locator;
  readonly 오류알림: Locator;
  readonly 구성원제목: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '리스트 만들기', level: 1 });
    this.이름칸 = this.본문.getByRole('textbox', { name: '리스트 이름' });
    this.답글범위 = this.본문.getByRole('combobox', { name: /리스트 구성원의 답글/ });
    this.홈에서숨기기 = this.본문.getByRole('checkbox', { name: /구성원을 홈에서 숨기기/ });
    this.만들기 = this.본문.getByRole('button', { name: '만들기', exact: true });
    this.오류알림 = page.getByRole('alert').first();
    this.구성원제목 = this.본문.getByRole('heading', { name: '리스트 구성원 관리', level: 1 });
  }

  선택지(이름: string): Locator {
    return this.답글범위.getByRole('option', { name: 이름, exact: true });
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(리스트만들기화면.주소);
    await this.이름칸.waitFor();
  }

  async 이름입력(이름: string): Promise<void> {
    await this.이름칸.fill(이름);
  }

  async 이름길이(): Promise<number> {
    return (await this.이름칸.inputValue()).length;
  }

  async 만들기누르기(): Promise<number> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/lists');
    await this.만들기.click({ noWaitAfter: true });
    return (await 응답).status();
  }

  async 빈채로만들기(): Promise<void> {
    await this.만들기.click({ force: true });
    await this.page.evaluate(() => new Promise<void>((끝) => requestAnimationFrame(() => requestAnimationFrame(() => 끝()))));
  }

  async 만들기만누르기(): Promise<void> {
    const 요청 = this.page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/api/v1/lists');
    await this.만들기.click({ noWaitAfter: true });
    await 요청;
  }

  선택지있나(이름: string): Promise<boolean> {
    return this.선택지(이름).count().then((수) => 수 > 0);
  }

  async 빠르게두번만들기(): Promise<void> {
    await this.만들기.dblclick();
  }

  async 새로고침(): Promise<void> {
    await this.page.reload({ waitUntil: 'commit' }).catch(끊긴이동만넘기기);
  }

  async 뒤로가기(): Promise<void> {
    await this.page.goBack({ waitUntil: 'commit' }).catch(끊긴이동만넘기기);
  }
}
