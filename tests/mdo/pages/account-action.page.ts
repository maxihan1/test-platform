import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 조치화면 {
  static readonly 주소 = '/admin/accounts/:번호/action/new';

  readonly 틀: 관리틀;
  readonly 이메일알림: Locator;
  readonly 신고글포함: Locator;
  readonly 경고틀: Locator;
  readonly 커스텀경고: Locator;
  readonly 조치취하기: Locator;
  readonly 경고틀추가링크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.이메일알림 = this.틀.본문.getByRole('checkbox', { name: '이메일로 사용자에게 알리기', exact: true });
    this.신고글포함 = this.틀.본문.getByRole('checkbox', { name: '신고된 게시물을 이메일에 포함', exact: true });
    this.경고틀 = this.틀.본문.getByRole('combobox', { name: '경고 틀 사용하기', exact: true });
    this.커스텀경고 = this.틀.본문.getByRole('textbox', { name: '커스텀 경고', exact: true });
    this.조치취하기 = this.틀.본문.getByRole('button', { name: '조치 취하기', exact: true });
    this.경고틀추가링크 = this.틀.본문.getByRole('link', { name: '경고 틀을 추가', exact: true });
  }

  async 열기(번호: string, 유형 = ''): Promise<void> {
    await this.page.goto(`${조치화면.주소.replace(':번호', 번호)}${유형 === '' ? '' : `?type=${유형}`}`);
    await this.틀.제목.waitFor();
  }

  async 주소열기(번호: string): Promise<number> {
    const 응답 = await this.page.goto(조치화면.주소.replace(':번호', 번호));
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  유형(이름: string): Locator {
    return this.틀.본문.getByRole('radio', { name: new RegExp(`^${이름} `) });
  }

  async 유형이름들(): Promise<string[]> {
    return this.틀.본문.getByRole('radio').evaluateAll((칸들) => 칸들.map((칸) => ((칸 as HTMLInputElement).labels?.[0]?.innerText ?? '').trim().split(/\s/)[0] ?? ''));
  }

  글자(글: string | RegExp): Locator {
    return this.틀.본문.getByText(글).first();
  }

  경고틀항목들(): Locator {
    return this.경고틀.getByRole('option');
  }

  async 유형고르기(이름: string): Promise<void> {
    await this.유형(이름).check();
  }

  async 경고틀고르기(글: string): Promise<void> {
    await this.경고틀.selectOption({ label: 글 });
  }

  async 커스텀경고쓰기(글: string): Promise<void> {
    await this.커스텀경고.fill(글);
  }

  async 커스텀경고모양(): Promise<{ 태그: string; 필수: boolean }> {
    return this.커스텀경고.evaluate((e) => ({ 태그: e.tagName.toLowerCase(), 필수: (e as HTMLTextAreaElement).required }));
  }

  async 알림끄기(): Promise<void> {
    await this.이메일알림.uncheck();
  }

  async 두번제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.조치취하기.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 제출후새로고침(): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST');
    await this.조치취하기.click({ noWaitAfter: true });
    await 응답;
    await this.page.reload().catch(() => undefined);
    await this.틀.제목.waitFor();
  }

  async 제출후뒤로가기(): Promise<void> {
    await this.제출();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  async 경고틀추가누르기(): Promise<void> {
    const 지금 = this.page.url();
    await this.경고틀추가링크.click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.조치취하기.click()]);
    await this.틀.제목.waitFor();
  }
}
